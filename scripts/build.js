#!/usr/bin/env node

import { execSync } from 'child_process';
import { existsSync, mkdirSync, cpSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');

console.log('🚀 Building AutoReel Maker...\n');

// Check if required tools are available
function checkRequirements() {
  console.log('📋 Checking requirements...');
  
  try {
    execSync('node --version', { stdio: 'pipe' });
    console.log('✅ Node.js found');
  } catch (error) {
    console.error('❌ Node.js not found. Please install Node.js 18+');
    process.exit(1);
  }

  try {
    execSync('npm --version', { stdio: 'pipe' });
    console.log('✅ npm found');
  } catch (error) {
    console.error('❌ npm not found. Please install npm');
    process.exit(1);
  }

  console.log('');
}

// Build frontend
function buildFrontend() {
  console.log('🎨 Building frontend...');
  
  try {
    process.chdir(join(rootDir, 'client'));
    execSync('npm run build', { stdio: 'inherit' });
    console.log('✅ Frontend built successfully\n');
  } catch (error) {
    console.error('❌ Frontend build failed');
    process.exit(1);
  } finally {
    process.chdir(rootDir);
  }
}

// Build backend
function buildBackend() {
  console.log('⚙️ Building backend...');
  
  try {
    execSync('npm run build', { stdio: 'inherit', cwd: rootDir });
    console.log('✅ Backend built successfully\n');
  } catch (error) {
    console.error('❌ Backend build failed');
    process.exit(1);
  }
}

// Create deployment artifacts
function createDeploymentArtifacts() {
  console.log('📦 Creating deployment artifacts...');

  const distDir = join(rootDir, 'dist');
  const frontendDistDir = join(rootDir, 'client', 'dist');
  const backendDistDir = join(rootDir, 'dist');

  // Create frontend deployment zip
  if (existsSync(frontendDistDir)) {
    console.log('📁 Creating frontend deployment package...');
    
    // Copy _redirects file to frontend dist
    const redirectsContent = '/* /index.html 200\n';
    writeFileSync(join(frontendDistDir, '_redirects'), redirectsContent);
    
    try {
      // Create zip of frontend dist contents (not the folder itself)
      process.chdir(frontendDistDir);
      execSync('zip -r ../../frontend-dist.zip .', { stdio: 'inherit' });
      process.chdir(rootDir);
      console.log('✅ Frontend package created: frontend-dist.zip');
    } catch (error) {
      console.log('⚠️ zip command not available, contents ready in client/dist/');
    }
  }

  // Create backend deployment package
  if (existsSync(backendDistDir)) {
    console.log('📁 Creating backend deployment package...');
    
    try {
      execSync('zip -r backend-dist.zip dist/ server/ shared/ package.json Dockerfile.backend', { 
        stdio: 'inherit',
        cwd: rootDir 
      });
      console.log('✅ Backend package created: backend-dist.zip');
    } catch (error) {
      console.log('⚠️ zip command not available, files ready for manual packaging');
    }
  }

  console.log('');
}

// Generate deployment instructions
function generateDeploymentInstructions() {
  console.log('📋 Deployment Instructions:');
  console.log('');
  console.log('Frontend (Netlify):');
  console.log('1. Upload contents of client/dist/ to Netlify');
  console.log('2. Or drag & drop frontend-dist.zip to Netlify deploy');
  console.log('3. Ensure _redirects file is included for SPA routing');
  console.log('');
  console.log('Backend (Render/Railway):');
  console.log('1. Connect your Git repository');
  console.log('2. Set build command: npm run build');
  console.log('3. Set start command: npm start');
  console.log('4. Add environment variables from .env.example');
  console.log('');
  console.log('Docker Deployment:');
  console.log('1. Use Dockerfile.backend for backend container');
  console.log('2. Set environment variables');
  console.log('3. Ensure FFmpeg and yt-dlp are available');
  console.log('');
  console.log('Environment Variables Required:');
  console.log('- OPENAI_API_KEY');
  console.log('- AWS_ACCESS_KEY_ID');
  console.log('- AWS_SECRET_ACCESS_KEY');
  console.log('- AWS_REGION');
  console.log('- S3_BUCKET');
  console.log('- DATABASE_URL');
  console.log('');
}

// Main build process
function main() {
  try {
    checkRequirements();
    buildFrontend();
    buildBackend();
    createDeploymentArtifacts();
    generateDeploymentInstructions();
    
    console.log('🎉 Build completed successfully!');
    console.log('');
    console.log('Next steps:');
    console.log('1. Deploy frontend to Netlify');
    console.log('2. Deploy backend to Render/Railway');
    console.log('3. Set up environment variables');
    console.log('4. Test the deployed application');
    
  } catch (error) {
    console.error('❌ Build failed:', error.message);
    process.exit(1);
  }
}

main();
