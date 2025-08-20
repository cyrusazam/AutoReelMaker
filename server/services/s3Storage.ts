import AWS from "aws-sdk";
import fs from "fs";
import path from "path";

export class S3Storage {
  private s3: AWS.S3;
  private bucket: string;

  constructor() {
    this.s3 = new AWS.S3({
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      region: process.env.AWS_REGION || "us-east-1",
    });
    
    this.bucket = process.env.S3_BUCKET || "autoreel-storage";
  }

  async uploadFile(filePath: string, key: string): Promise<string> {
    try {
      const fileContent = fs.readFileSync(filePath);
      const contentType = this.getContentType(filePath);
      
      const params = {
        Bucket: this.bucket,
        Key: key,
        Body: fileContent,
        ContentType: contentType,
      };

      const result = await this.s3.upload(params).promise();
      return result.Location;
    } catch (error) {
      throw new Error(`S3 upload failed: ${error.message}`);
    }
  }

  async uploadBuffer(buffer: Buffer, key: string, contentType: string): Promise<string> {
    try {
      const params = {
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: contentType,
      };

      const result = await this.s3.upload(params).promise();
      return result.Location;
    } catch (error) {
      throw new Error(`S3 buffer upload failed: ${error.message}`);
    }
  }

  async downloadFile(url: string, localPath: string): Promise<string> {
    try {
      // Extract key from S3 URL
      const urlParts = url.split('/');
      const key = urlParts.slice(3).join('/'); // Remove https://bucket.s3.region.amazonaws.com/
      
      const params = {
        Bucket: this.bucket,
        Key: key,
      };

      const result = await this.s3.getObject(params).promise();
      
      const fullPath = path.resolve("/tmp", localPath);
      fs.writeFileSync(fullPath, result.Body as Buffer);
      
      return fullPath;
    } catch (error) {
      throw new Error(`S3 download failed: ${error.message}`);
    }
  }

  async getSignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
    try {
      // Extract key from full URL if needed
      const keyOnly = key.includes('amazonaws.com/') 
        ? key.split('amazonaws.com/')[1] 
        : key;
        
      const params = {
        Bucket: this.bucket,
        Key: keyOnly,
        Expires: expiresIn,
      };

      return this.s3.getSignedUrl('getObject', params);
    } catch (error) {
      throw new Error(`Failed to generate signed URL: ${error.message}`);
    }
  }

  async deleteFile(key: string): Promise<void> {
    try {
      const keyOnly = key.includes('amazonaws.com/') 
        ? key.split('amazonaws.com/')[1] 
        : key;
        
      const params = {
        Bucket: this.bucket,
        Key: keyOnly,
      };

      await this.s3.deleteObject(params).promise();
    } catch (error) {
      throw new Error(`S3 delete failed: ${error.message}`);
    }
  }

  private getContentType(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    
    const contentTypes: Record<string, string> = {
      '.mp4': 'video/mp4',
      '.mov': 'video/quicktime',
      '.avi': 'video/x-msvideo',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.wav': 'audio/wav',
      '.mp3': 'audio/mpeg',
    };
    
    return contentTypes[ext] || 'application/octet-stream';
  }

  async createMultipartUpload(key: string, contentType: string) {
    const params = {
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType,
    };

    return await this.s3.createMultipartUpload(params).promise();
  }

  async uploadPart(
    uploadId: string,
    key: string,
    partNumber: number,
    body: Buffer
  ) {
    const params = {
      Bucket: this.bucket,
      Key: key,
      PartNumber: partNumber,
      UploadId: uploadId,
      Body: body,
    };

    return await this.s3.uploadPart(params).promise();
  }

  async completeMultipartUpload(
    uploadId: string,
    key: string,
    parts: AWS.S3.CompletedPart[]
  ) {
    const params = {
      Bucket: this.bucket,
      Key: key,
      UploadId: uploadId,
      MultipartUpload: {
        Parts: parts,
      },
    };

    return await this.s3.completeMultipartUpload(params).promise();
  }
}

export const s3Storage = new S3Storage();
