import { defineRailway, github, project, service } from "railway/iac";

// Scope ownership to the game. Keep Postgres and its volume outside this partial.
export const partial = "gk99-web";

export default defineRailway((ctx) => {
  if (ctx.projectName !== "doop" || !ctx.isEnvironment("gk99-staging")) {
    throw new Error("Only doop / gk99-staging is supported.");
  }

  const gk99Web = service("gk99-web", {
    source: github("jacky105402002/glimmerkeep-99", { branch: "staging/glimmerkeep-99", checkSuites: false }),
    build: { buildEnvironment: "V3", builder: "DOCKERFILE", dockerfilePath: "Dockerfile" },
    deploy: {
      healthcheckPath: "/api/health",
      healthcheckTimeout: 100,
      restartPolicyType: "ON_FAILURE",
      restartPolicyMaxRetries: 3,
    },
    replicas: { "iad": 1 },
  });

  return project("doop", {
    variables: { managed: false },
    resources: [gk99Web],
  });
});
