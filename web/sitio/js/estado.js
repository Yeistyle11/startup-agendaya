// Estado compartido de la página.
export const estado = {
  meta: null,
  editandoId: null, // null = creando
  lista: { pagina: 1, registros: [], hayMas: false, filtros: {} },
};
