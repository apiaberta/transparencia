module.exports = {
    apps: [
        {
            name: "apiaberta-transparencia",
            cwd: __dirname,
            script: "npm",
            args: "start",
            instances: 1,
            exec_mode: "fork",
            env: {
                NODE_ENV: "production",
                PORT: 3021,
                API_BASE_URL: "https://api.apiaberta.pt",
            },
        },
    ],
};
