/** BackEndPy publicado no Railway. Para usar um Django local, troque por 'http://localhost:8000'. */
const BACKEND_URL = 'https://jw-cobranca.up.railway.app';

export const environment = {
  production: false,
  /** Raiz do BackEndPy (Django). Usado para o admin e para os documentos (PDF/Word). */
  backendUrl: BACKEND_URL,
  /** Prefixo da API REST do BackEndPy. */
  apiUrl: `${BACKEND_URL}/api`,
};
