#!/usr/bin/env node

import { execSync } from 'child_process';
import { existsSync, writeFileSync, readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');

console.log('🚀 Setting up AutoReel Maker...\n');

// Check if required tools are available
function checkRequirements() {
  console.log('📋 Checking requirements...');
  
  const requirements = [
    { name: 'Node.js', command: 'node --version', required: true },
    { name: 'npm', command: 'npm --version', required: true },
    { name: 'FFmpeg', command: 'ffmpeg -version', required: false },
    { name: 'Python3', command: 'python3 --version', required: false },
    { name: 'PostgreSQL', command: 'psql --version', required: false },
  ];

  for (const req of requirements) {
    try {
      execSync(req.command, { stdio: 'pipe' });
      console.log(`✅ ${req.name} found`);
    } catch (error) {
      if (req.required) {
        console.error(`❌ ${req.name} not found. Please install ${req.name}`);
        process.exit(1);
      } else {
        console.log(`⚠️ ${req.name} not found (optional for development)`);
      }
    }
  }

  console.log('');
}

// Install dependencies
function installDependencies() {
  console.log('📦 Installing dependencies...');
  
  // Install root dependencies
  console.log('Installing root dependencies...');
  try {
    execSync('npm install', { stdio: 'inherit', cwd: rootDir });
    console.log('✅ Root dependencies installed');
  } catch (error) {
    console.error('❌ Failed to install root dependencies');
    process.exit(1);
  }

  console.log('');
}

// Setup environment file
function setupEnvironment() {
  console.log('🔧 Setting up environment...');
  
  const envPath = join(rootDir, '.env');
  const envExamplePath = join(rootDir, '.env.example');
  
  if (!existsSync(envPath) && existsSync(envExamplePath)) {
    try {
      const envExample = readFileSync(envExamplePath, 'utf8');
      writeFileSync(envPath, envExample);
      console.log('✅ Created .env file from template');
      console.log('⚠️ Please update .env with your actual API keys and credentials');
    } catch (error) {
      console.error('❌ Failed to create .env file');
    }
  } else if (existsSync(envPath)) {
    console.log('✅ .env file already exists');
  } else {
    console.log('⚠️ No .env.example template found');
  }

  console.log('');
}

// Check database connection
function checkDatabase() {
  console.log('🗃️ Checking database...');
  
  const envPath = join(rootDir, '.env');
  if (existsSync(envPath)) {
    try {
      const envContent = readFileSync(envPath, 'utf8');
      const dbUrl = envContent.match(/DATABASE_URL=(.+)/)?.[1];
      
      if (dbUrl && dbUrl !== 'postgresql://username:password@localhost:5432/autoreel') {
        console.log('✅ Database URL configured');
        console.log('💡 Run "npm run db:push" to set up database schema');
      } else {
        console.log('⚠️ Please configure DATABASE_URL in .env file');
      }
    } catch (error) {
      console.log('⚠️ Could not read .env file');
    }
  } else {
    console.log('⚠️ No .env file found');
  }

  console.log('');
}

// Setup instructions
function showSetupInstructions() {
  console.log('📋 Setup Instructions:');
  console.log('');
  console.log('1. Environment Variables:');
  console.log('   - Update .env with your API keys:');
  console.log('     • OPENAI_API_KEY (required)');
  console.log('     • AWS credentials (required)');
  console.log('     • DATABASE_URL (required)');
  console.log('');
  console.log('2. Database Setup:');
  console.log('   - Create a PostgreSQL database');
  console.log('   - Update DATABASE_URL in .env');
  console.log('   - Run: npm run db:push');
  console.log('');
  console.log('3. AWS S3 Setup:');
  console.log('   - Create an S3 bucket');
  console.log('   - Configure CORS for file uploads');
  console.log('   - Update S3_BUCKET in .env');
  console.log('');
  console.log('4. Development:');
  console.log('   - Run: npm run dev');
  console.log('   - Visit: http://localhost:5000');
  console.log('');
  console.log('5. Production:');
  console.log('   - Run: npm run build');
  console.log('   - Deploy frontend to Netlify');
  console.log('   - Deploy backend to Render/Railway');
  console.log('');
}

// Install system dependencies (for Docker/Linux)
function installSystemDependencies() {
  console.log('🛠️ Checking system dependencies...');
  
  // Check if running in Docker or Linux environment
  if (process.platform === 'linux') {
    try {
      // Try to install FFmpeg and yt-dlp if not available
      execSync('which ffmpeg', { stdio: 'pipe' });
      console.log('✅ FFmpeg found');
    } catch (error) {
      console.log('⚠️ FFmpeg not found. Install with:');
      console.log('   - Ubuntu/Debian: sudo apt install ffmpeg');
      console.log('   - CentOS/RHEL: sudo yum install ffmpeg');
      console.log('   - Alpine: apk add ffmpeg');
    }

    try {
      execSync('which yt-dlp', { stdio: 'pipe' });
      console.log('✅ yt-dlp found');
    } catch (error) {
      console.log('⚠️ yt-dlp not found. Install with:');
      console.log('   - pip3 install yt-dlp');
    }
  } else {
    console.log('💡 For development on macOS/Windows:');
    console.log('   - Install FFmpeg: https://ffmpeg.org/download.html');
    console.log('   - Install yt-dlp: pip3 install yt-dlp');
  }

  console.log('');
}

// Health check
function healthCheck() {
  console.log('🏥 Running health check...');
  
  const checks = [];
  
  // Check Node.js version
  try {
    const nodeVersion = execSync('node --version', { encoding: 'utf8' }).trim();
    const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
    if (majorVersion >= 18) {
      checks.push({ name: 'Node.js version', status: 'pass', details: nodeVersion });
    } else {
      checks.push({ name: 'Node.js version', status: 'warn', details: `${nodeVersion} (recommend 18+)` });
    }
  } catch (error) {
    checks.push({ name: 'Node.js version', status: 'fail', details: 'Not found' });
  }

  // Check package.json
  const packagePath = join(rootDir, 'package.json');
  if (existsSync(packagePath)) {
    checks.push({ name: 'package.json', status: 'pass', details: 'Found' });
  } else {
    checks.push({ name: 'package.json', status: 'fail', details: 'Not found' });
  }

  // Check node_modules
  const nodeModulesPath = join(rootDir, 'node_modules');
  if (existsSync(nodeModulesPath)) {
    checks.push({ name: 'Dependencies', status: 'pass', details: 'Installed' });
  } else {
    checks.push({ name: 'Dependencies', status: 'fail', details: 'Not installed' });
  }

  // Print results
  for (const check of checks) {
    const icon = check.status === 'pass' ? '✅' : check.status === 'warn' ? '⚠️' : '❌';
    console.log(`${icon} ${check.name}: ${check.details}`);
  }

  console.log('');
}

// Main setup process
function main() {
  try {
    checkRequirements();
    installDependencies();
    setupEnvironment();
    installSystemDependencies();
    checkDatabase();
    healthCheck();
    showSetupInstructions();
    
    console.log('🎉 Setup completed successfully!');
    console.log('');
    console.log('Next steps:');
    console.log('1. Configure environment variables in .env');
    console.log('2. Set up database with: npm run db:push');
    console.log('3. Start development with: npm run dev');
    
  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    process.exit(1);
  }
}

main();
