// Usuários: o BackEndPy não tem API de usuários; o cadastro é feito no admin do Django.

// ─── Escritorio ──────────────────────────────────────────
export interface Escritorio {
  id: string;
  nome: string;
  email: string | null;
  endereco: string | null;
  fone: string | null;
}

export type CreateEscritorio = Omit<Escritorio, 'id'>;
export type UpdateEscritorio = Omit<Escritorio, 'id'>;

// ─── Entidade ────────────────────────────────────────────
export interface Entidade {
  id: string;
  codigo: string;
  nome: string;
  escritorioId: string;
  escritorioNome: string | null;
}

export interface CreateEntidade {
  codigo: string;
  nome: string;
}

export type UpdateEntidade = CreateEntidade;

// ─── Escola ──────────────────────────────────────────────
export interface Escola {
  id: string;
  codigo: string;
  nome: string;
  endereco: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
  cep: string | null;
  email: string | null;
  obs: string | null;
  entidadeId: string;
  entidadeNome: string | null;
}

export interface CreateEscola {
  codigo: string;
  nome: string;
  endereco: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
  cep: string | null;
  email: string | null;
  obs: string | null;
  entidadeId: string;
}

export type UpdateEscola = CreateEscola;

// ─── Responsavel ─────────────────────────────────────────
export interface Responsavel {
  id: string;
  cpf: string;
  nome: string;
  nascimento: string | null;
  endereco: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
  cep: string | null;
  rg: string | null;
  rgEmissao: string | null;
  estadoCivil: string | null;
  telefones: string | null;
  email: string | null;
  obs: string | null;
  entidadeId: string;
  entidadeNome: string | null;
}

export interface CreateResponsavel {
  cpf: string;
  nome: string;
  nascimento: string | null;
  endereco: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
  cep: string | null;
  rg: string | null;
  rgEmissao: string | null;
  estadoCivil: string | null;
  telefones: string | null;
  email: string | null;
  obs: string | null;
  entidadeId: string;
}

export type UpdateResponsavel = CreateResponsavel;

// ─── Domínio simples (id numérico) ───────────────────────
export interface Alinea {
  id: number;
  nome: string;
}

/** Criação de tabelas com id inteiro informado pelo usuário (Banco, Tipo de cobrança, Alínea). */
export interface CodigoNomeDto {
  id?: number;
  nome: string;
}

export interface Banco {
  id: number;
  nome: string;
}

export interface TipoCobranca {
  id: number;
  nome: string;
}

export interface Indice {
  id: number;
  ano: number;
  mes: number;
  valorIndice: number;
}

// ─── Escopo de escritório (id guid) ──────────────────────
export interface EscritorioScopedEntity {
  id: string;
  nome: string;
  escritorioId: string;
}

export type Andamento = EscritorioScopedEntity;
export type Lugar = EscritorioScopedEntity;
export type PosicaoCheque = EscritorioScopedEntity;
export type PosicaoContrato = EscritorioScopedEntity;

// ─── Responsável (autocomplete) ──────────────────────────
export interface ResponsavelOption {
  id: string;
  nome: string;
  cpf: string;
}

// ─── Dívida ──────────────────────────────────────────────
/** Campos editáveis (enviados na criação/alteração). Datas no formato yyyy-MM-dd. */
export interface DividaSave {
  // Aba: Dívida
  entidadeId: string;
  responsavelId: string;
  tipoCobrancaId: number;
  numeroCobranca: string;
  bancoId: number | null;
  agencia: string | null;
  conta: string | null;
  alineaId: number | null;
  dataVencimento: string;
  valorCobranca: number;
  valorCobrancaAcao: number | null;
  statusValorAcao: boolean | null;
  parcela: string | null;
  valorMulta: number | null;
  valorJuro: number | null;
  dataAcertoMantenedora: string | null;
  valorPago: number | null;
  numeroContrato: string | null;
  responsavelAtualId: string | null;
  statusBolsista: boolean | null;
  statusEstornado: boolean | null;
  codigoAluno: number | null;
  nomeAluno: string | null;
  serie: string | null;
  ano: number | null;
  escolaId: string | null;

  // Aba: Cálculo
  dataInicioJuro: string | null;
  dataAcertoJw: string | null;
  numeroDias: number | null;
  mesInicioCorrecao: number | null;
  anoInicioCorrecao: number | null;
  indiceInicial: number | null;
  mesFimCorrecao: number | null;
  anoFimCorrecao: number | null;
  indiceFinal: number | null;
  valorCorrigido: number | null;
  percentualMulta: number | null;
  valorMultaJw: number | null;
  percentualJuros: number | null;
  valorJuroJw: number | null;
  valorSubtotal: number | null;
  percentualHonorarios: number | null;
  valorHonorarios: number | null;
  valorTotal: number | null;
  statusPagoJw: boolean | null;
  dataPagoJw: string | null;
  valorCobrado: number | null;

  // Aba: Complemento
  numeroRecibo: number | null;
  nomeResponsavelCobranca: string | null;
  posicaoContratoId: string | null;
  posicaoChequeId: string | null;
  andamentoId: string | null;
  lugarId: string | null;
  statusAcao: boolean | null;
  statusSpcNaoEnviar: boolean | null;
  statusNaoEnviarCarta: boolean | null;
  statusAcordo: boolean | null;
  statusSpcBaixaManual: boolean | null;
  statusSpcBaixar: boolean | null;
  pasta: string | null;
  numeroVara: string | null;
  numeroProcesso: string | null;
  dataAcao: string | null;
  dataSpcEnvio: string | null;
  statusSpcEnvio: string | null;
  dataSpcBaixa: string | null;
  statusSpcBaixa: string | null;
  remessaSpcEnvio: number | null;
  remessaSpcBaixa: number | null;
  dataAcertoJwMantenedora: string | null;

  // Aba: Observações
  /** Observações da própria dívida (aba "Observações da Dívida"). */
  obsJw: string | null;
  /** obs do responsável da dívida (lida e gravada no responsável pelo BackEndPy). */
  obsResponsavel: string | null;

  // Campos que existem só no BackEndPy
  dataResponsavelCobranca: string | null;
  statusCancelado: boolean | null;
}

/** Dívida completa, com campos somente leitura e rótulos. */
export interface Divida extends DividaSave {
  id: string;
  /** Código vindo da importação (único, somente leitura). */
  codigoCobranca: number | null;
  /** Acordo ao qual a dívida está vinculada (somente leitura). */
  acordoData: string | null;
  acordoValor: number | null;
  dataPrimeiraImportacao: string | null;
  dataUltimaImportacao: string | null;
  dataImpressaoCarta: string | null;
  alteradoEm: string;
  alteradoPorId: number | null;
  alteradoPorNome: string | null;
  responsavelNome: string | null;
  responsavelCpf: string | null;
  responsavelAtualNome: string | null;
  responsavelAtualCpf: string | null;
}

/** Linha do grid de consulta. */
export interface DividaListItem {
  id: string;
  entidadeNome: string;
  responsavelNome: string;
  tipoCobrancaNome: string;
  numeroCobranca: string;
  parcela: string | null;
  dataVencimento: string;
  valorCobranca: number;
  valorPago: number | null;
  nomeAluno: string | null;
  responsavelId: string;
  escolaId: string | null;
  statusAcordo: boolean | null;
  statusCancelado: boolean | null;
  statusPagoJw: boolean | null;
  statusEstornado: boolean | null;
  statusNaoEnviarCarta: boolean | null;
}

// ─── Acordo ──────────────────────────────────────────────
/** Linha do grid de acordos. */
export interface AcordoResumo {
  id: string;
  data: string;
  valor: number;
  responsavelId: string;
  responsavelNome: string;
  responsavelCpf: string;
  qtdDividas: number;
  qtdParcelas: number;
  qtdPagas: number;
}

/** Linha da tabela acordo_parcela. */
export interface AcordoParcela {
  id: string | null;
  vencimento: string;
  valor: number;
  dataPagamento: string | null;
  /** Já tem baixa distribuída nas dívidas (não pode mais ser alterada). */
  baixada: boolean;
}

/** Dívida vinculada (ou a vincular) ao acordo. */
export interface AcordoDivida {
  id: string;
  entidadeId: string;
  entidadeNome: string;
  responsavelId: string;
  responsavelNome: string;
  numeroCobranca: string;
  parcela: string | null;
  dataVencimento: string;
  valorCobranca: number;
  nomeAluno: string | null;
  /** Preenchidos na busca: indica se a dívida já está em algum acordo. */
  emAcordo?: boolean;
  acordoId?: string | null;
  acordoData?: string | null;
}

export interface AcordoDetalhe {
  id: string;
  data: string;
  valor: number;
  entidadeId: string;
  responsavelId: string;
  responsavelNome: string;
  responsavelCpf: string;
  parcelas: AcordoParcela[];
  dividas: AcordoDivida[];
  /** Alguma parcela já baixada: acordo fica somente leitura. */
  temBaixas: boolean;
}

/** Dados gravados ao clicar em Gravar. */
export interface AcordoSave {
  responsavelId: string;
  data: string;
  valor: number;
  parcelas: { vencimento: string; valor: number; dataPagamento: string | null }[];
  dividaIds: string[];
}

// ─── Template Carta ──────────────────────────────────────
export interface TemplateCarta {
  id: string;
  nome: string;
  texto: string;
  escritorioId: string;
  criadoEm: string;
  atualizadoEm: string;
}

export interface CreateTemplateCarta {
  nome: string;
  texto: string;
}

export type UpdateTemplateCarta = CreateTemplateCarta;
