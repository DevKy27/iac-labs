// Les indices, rendus visibles : chaque message d'échec se termine par le geste qui ouvre l'indice de l'étape.
// En novembre, les indices n'ont pas servi parce que personne n'y pensait.
export const avecIndice = (lab, step, checks) =>
  checks.map((check) => ({
    ...check,
    run: async (ctx) => {
      try {
        return await check.run(ctx);
      } catch (error) {
        if (!/npx lab hint/.test(error.message)) error.message = `${error.message} Bloqué ? npx lab hint ${lab} ${step}`;
        throw error;
      }
    }
  }));
