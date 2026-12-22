module.exports = {
  "client/src/**/*.{ts,tsx}": () => [
    "npm run typecheck:client",
    "npm --prefix client run lint -- --fix",
  ],
  "server/**/*.{ts,tsx}": () => "npm run typecheck:server",
};
