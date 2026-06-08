/** Tipos compartilhados entre frontend e backend. */

/** Resposta paginada padrão da API. */
export type Paginated<T> = {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export function paginate<T>(
  data: T[],
  total: number,
  page: number,
  pageSize: number,
): Paginated<T> {
  return {
    data,
    page,
    pageSize,
    total,
    totalPages: pageSize > 0 ? Math.ceil(total / pageSize) : 0,
  };
}

/** Corpo padrão de erro da API. */
export type ApiErrorBody = {
  statusCode: number;
  error: string;
  message: string;
  /** Identificador de correlação para rastrear o erro em logs/observabilidade. */
  correlationId?: string;
};
