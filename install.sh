#!/usr/bin/env bash
set -e

echo "=== EugineBill Lite (Hotspot Manager) Installer ==="

if ! command -v node &> /dev/null; then
  echo "Installing Node.js 20..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

if ! command -v pm2 &> /dev/null; then
  echo "Installing PM2..."
  sudo npm install -g pm2
fi

if [ ! -f .env ]; then
  echo 'DATABASE_URL="file:./dev.db"' > .env
fi

echo "Installing dependencies..."
npm install

echo "Setting up database..."
npx prisma db push
npx prisma generate

echo "Building production app..."
npm run build

echo "Starting app with PM2 on port 3001..."
pm2 start ecosystem.config.js
pm2 save

echo "=== Done! App running on http://localhost:3001 ==="
