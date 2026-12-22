/** Erro de API com status HTTP e código estável (a CLI e as IAs leem o `code`). */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (what = 'Registro') => new ApiError(404, 'nao_encontrado', `${what} não encontrado.`);
export const forbidden = (message = 'Seu perfil não pode fazer isto.') => new ApiError(403, 'sem_permissao', message);
export const badRequest = (message: string, details?: unknown) => new ApiError(400, 'requisicao_invalida', message, details);
