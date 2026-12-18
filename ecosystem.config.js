module.exports = {
  apps: [
    {
      name: 'euginebill-hotspot',
      script: 'npm',
      args: 'start -- -p 3001',
      env: {
        NODE_ENV: 'production',
        PORT: 3001,
      },
    },
  ],
};
