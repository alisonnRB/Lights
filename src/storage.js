export const load = (key, fallback) => {
  try {
    const value = localStorage.getItem(`lights:${key}`);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
};

export const save = (key, value) => {
  try {
    localStorage.setItem(`lights:${key}`, JSON.stringify(value));
  } catch {
    // armazenamento indisponível (modo privado): segue sem salvar
  }
};
