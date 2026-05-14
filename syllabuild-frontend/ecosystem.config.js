module.exports = {
  apps: [
    {
      name: 'Syllabuild-Client',
      script: 'npm',
      args: 'run dev:https',
      env: {
        NODE_ENV: 'development'
      }
    }
  ]
};
