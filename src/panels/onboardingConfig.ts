import { z } from 'zod';
import type { ImageKind } from '../lib/prepareImage';

/*
 * Cadastro obrigatório do primeiro acesso (arquiteto e lojista).
 * As listas e as regras espelham o servidor (server/src/lib/onboarding.ts), que valida de novo e é quem manda.
 */
export type OnboardingType = 'ARQUITETO' | 'LOJISTA' | 'PARCEIRO' | 'COLABORADOR';

export const STORE_SEGMENTS = ['Móveis e planejados', 'Revestimentos', 'Pedras e mármores', 'Decoração', 'Iluminação', 'Vidros e esquadrias', 'Construção', 'Paisagismo'];
export const PROFESSIONAL_ROLES = ['Arquiteto(a) e urbanista', 'Designer de interiores', 'Paisagista', 'Engenheiro(a) civil', 'Designer de mobiliário', 'Técnico(a) em edificações'];
export const PROFESSIONAL_SPECIALTIES = ['Residencial', 'Comercial', 'Interiores', 'Reforma e retrofit', 'Paisagismo', 'Iluminação e luminotécnica', 'Consultoria'];
export const PARTNER_CATEGORIES = ['Gastronomia', 'Cafeteria', 'Bem-estar e academia', 'Saúde', 'Beleza', 'Educação', 'Serviços', 'Floricultura', 'Coworking', 'Lazer', 'Turismo', 'Hospedagem', 'Fotografia', 'Arte e cultura', 'Automotivo'];
export const OFFER_MONTHS = ['3', '6', '12'];
export const OFFER_MONTHS_LABEL: Record<string, string> = { '3': '3 meses', '6': '6 meses', '12': '12 meses' };
export const REGISTRY_TYPES = ['CAU', 'CREA', 'CFT', 'Outro'];
export const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];

export type FieldDef = {
  name: string;
  label: string;
  type: 'text' | 'tel' | 'email' | 'textarea' | 'select' | 'image';
  placeholder?: string;
  help?: string;
  options?: string[];
  /** Nome mostrado de cada opção, quando diferente do valor enviado. */
  optionLabels?: Record<string, string>;
  optional?: boolean;
  /** Ocupa só metade da linha (duas colunas). */
  half?: boolean;
  imageKind?: ImageKind;
};

export type StepDef = { id: string; title: string; hint: string; fields: FieldDef[] };

const required = (label: string) => z.string({ error: `Preencha ${label}.` }).trim().min(1, `Preencha ${label}.`);
const long = (label: string) => required(label).min(40, 'Escreva pelo menos 40 caracteres.').max(600, 'No máximo 600 caracteres.');
const phone = z.string().trim().refine((v) => { const n = v.replace(/\D/g, ''); return n.length >= 10 && n.length <= 13; }, 'Informe o telefone com DDD.');
const instagram = z.string().trim().regex(/^$|^@?[\w.]{1,30}$/, 'Instagram inválido (ex.: @minhaloja).');
const email = z.string().trim().regex(/^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'E-mail inválido.');
const choose = (label: string, options: string[]) => z.string().refine((v) => options.includes(v), `Escolha ${label}.`);

export const storeSchema = z.object({
  name: required('o nome da loja').min(2, 'O nome precisa de pelo menos 2 letras.').max(80),
  segment: choose('a categoria', STORE_SEGMENTS),
  description: long('o texto sobre a loja'),
  rep: required('o nome do responsável').min(2).max(80),
  phone,
  contactEmail: email,
  instagram,
  address: required('o endereço').min(5, 'Informe o endereço completo.').max(160),
  city: required('a cidade'),
  uf: choose('o estado', UFS),
  logo: required('o logo'),
  img: required('a foto da loja'),
});

export const professionalSchema = z.object({
  name: required('o seu nome').min(2, 'O nome precisa de pelo menos 2 letras.').max(80),
  role: choose('a formação', PROFESSIONAL_ROLES),
  registryType: choose('o conselho', REGISTRY_TYPES),
  registryNumber: required('o número do registro').min(3, 'Número do registro muito curto.').max(30),
  specialty: choose('a especialidade', PROFESSIONAL_SPECIALTIES),
  description: long('o texto sobre você'),
  phone,
  contactEmail: email,
  instagram,
  city: required('a cidade'),
  uf: choose('o estado', UFS),
  img: required('a sua foto'),
  cover: required('a foto de capa'),
});

const requiredEmail = z.string().trim().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Informe um e-mail válido.');

export const partnerSchema = z.object({
  name: required('o nome do estabelecimento').min(2, 'O nome precisa de pelo menos 2 letras.').max(80),
  category: choose('a categoria', PARTNER_CATEGORIES),
  description: long('o texto sobre o estabelecimento'),
  rep: required('o nome do responsável').min(2).max(80),
  phone,
  contactEmail: email,
  instagram,
  address: required('o endereço').min(5, 'Informe o endereço completo.').max(160),
  city: required('a cidade'),
  uf: choose('o estado', UFS),
  logo: required('o logo'),
  img: required('a foto do estabelecimento'),
  offerName: required('o nome da vantagem').min(3, 'O nome da vantagem precisa de pelo menos 3 letras.').max(80),
  offerRule: required('a regra de uso').min(20, 'Explique a regra em pelo menos 20 caracteres.').max(300, 'No máximo 300 caracteres.'),
  offerMonths: choose('por quanto tempo a vantagem vale', OFFER_MONTHS),
});

export const employeeSchema = z.object({
  name: required('o seu nome completo').min(2, 'O nome precisa de pelo menos 2 letras.').max(80),
  company: required('a empresa vinculada').min(2, 'Informe a empresa.').max(80),
  jobTitle: required('o cargo ou setor').min(2, 'Informe o cargo ou setor.').max(60),
  corporateEmail: requiredEmail,
  phone,
  employeeId: z.string().trim().max(30, 'No máximo 30 caracteres.'),
});

export const SCHEMAS = { LOJISTA: storeSchema, ARQUITETO: professionalSchema, PARCEIRO: partnerSchema, COLABORADOR: employeeSchema } as const;

export const STEPS: Record<OnboardingType, StepDef[]> = {
  PARCEIRO: [
    {
      id: 'estabelecimento', title: 'Seu estabelecimento', hint: 'Como a sua empresa aparece no Clube de Parceiros G+.',
      fields: [
        { name: 'name', label: 'Nome do estabelecimento', type: 'text', placeholder: 'Ex.: Café Aurora' },
        { name: 'category', label: 'Categoria', type: 'select', options: PARTNER_CATEGORIES, placeholder: 'Escolha a categoria' },
        { name: 'description', label: 'Sobre o estabelecimento', type: 'textarea', placeholder: 'Conte o que oferece, há quanto tempo atua e o que o torna especial.', help: 'Mínimo de 40 caracteres.' },
      ],
    },
    {
      id: 'contato', title: 'Contato e endereço', hint: 'Como a equipe G+ e os participantes encontram você.',
      fields: [
        { name: 'rep', label: 'Responsável', type: 'text', placeholder: 'Nome de quem cuida da parceria', half: true },
        { name: 'phone', label: 'Telefone ou WhatsApp', type: 'tel', placeholder: '(91) 90000-0000', half: true },
        { name: 'contactEmail', label: 'E-mail de contato', type: 'email', placeholder: 'contato@seuestabelecimento.com.br', optional: true, half: true },
        { name: 'instagram', label: 'Instagram', type: 'text', placeholder: '@seuestabelecimento', optional: true, half: true },
        { name: 'address', label: 'Endereço', type: 'text', placeholder: 'Rua, número e bairro' },
        { name: 'city', label: 'Cidade', type: 'text', placeholder: 'Belém', half: true },
        { name: 'uf', label: 'Estado', type: 'select', options: UFS, placeholder: 'UF', half: true },
      ],
    },
    {
      id: 'imagens', title: 'Logo e foto', hint: 'As imagens do seu cartão no Clube.',
      fields: [
        { name: 'logo', label: 'Logo', type: 'image', imageKind: 'logo', help: 'PNG, JPG ou WebP. Fundo claro funciona melhor.' },
        { name: 'img', label: 'Foto do estabelecimento', type: 'image', imageKind: 'photo', help: 'Fachada ou ambiente. Imagem horizontal fica melhor.' },
      ],
    },
    {
      id: 'vantagem', title: 'Sua vantagem', hint: 'O que você oferece aos participantes. Depois da aprovação, ela entra no Clube.',
      fields: [
        { name: 'offerName', label: 'Nome da vantagem', type: 'text', placeholder: 'Ex.: Café cortesia' },
        { name: 'offerRule', label: 'Regra de uso', type: 'textarea', placeholder: 'Ex.: Um café coado por visita, mediante apresentação do código ativo.', help: 'Explique em poucas palavras como e quando a vantagem vale.' },
        { name: 'offerMonths', label: 'Validade da vantagem', type: 'select', options: OFFER_MONTHS, optionLabels: OFFER_MONTHS_LABEL, placeholder: 'Por quanto tempo vale' },
      ],
    },
  ],
  COLABORADOR: [
    {
      id: 'voce', title: 'Você e a empresa', hint: 'Quem você é e onde trabalha.',
      fields: [
        { name: 'name', label: 'Nome completo', type: 'text', placeholder: 'Como aparece no seu cadastro' },
        { name: 'company', label: 'Empresa vinculada', type: 'text', placeholder: 'Nome da empresa participante' },
        { name: 'jobTitle', label: 'Cargo ou setor', type: 'text', placeholder: 'Ex.: Atendimento' },
      ],
    },
    {
      id: 'contato', title: 'Contato e vínculo', hint: 'A equipe G+ usa estes dados para confirmar o seu vínculo.',
      fields: [
        { name: 'corporateEmail', label: 'E-mail corporativo', type: 'email', placeholder: 'nome@empresa.com.br' },
        { name: 'phone', label: 'Telefone ou WhatsApp', type: 'tel', placeholder: '(91) 90000-0000', half: true },
        { name: 'employeeId', label: 'Matrícula', type: 'text', placeholder: 'Identificador interno', optional: true, half: true },
      ],
    },
  ],
  LOJISTA: [
    {
      id: 'loja', title: 'Sua loja', hint: 'Como a loja aparece para arquitetos e clientes.',
      fields: [
        { name: 'name', label: 'Nome da loja', type: 'text', placeholder: 'Ex.: Casa Aurora Móveis' },
        { name: 'segment', label: 'Categoria', type: 'select', options: STORE_SEGMENTS, placeholder: 'Escolha a categoria' },
        { name: 'description', label: 'Sobre a loja', type: 'textarea', placeholder: 'Conte o que a loja vende, há quanto tempo atua e o que a diferencia.', help: 'Mínimo de 40 caracteres.' },
      ],
    },
    {
      id: 'contato', title: 'Contato e endereço', hint: 'Como os clientes encontram e falam com você.',
      fields: [
        { name: 'rep', label: 'Responsável', type: 'text', placeholder: 'Nome de quem atende pela loja', half: true },
        { name: 'phone', label: 'Telefone ou WhatsApp', type: 'tel', placeholder: '(91) 90000-0000', half: true },
        { name: 'contactEmail', label: 'E-mail de contato', type: 'email', placeholder: 'contato@sualoja.com.br', optional: true, half: true },
        { name: 'instagram', label: 'Instagram', type: 'text', placeholder: '@sualoja', optional: true, half: true },
        { name: 'address', label: 'Endereço', type: 'text', placeholder: 'Rua, número e bairro' },
        { name: 'city', label: 'Cidade', type: 'text', placeholder: 'Belém', half: true },
        { name: 'uf', label: 'Estado', type: 'select', options: UFS, placeholder: 'UF', half: true },
      ],
    },
    {
      id: 'imagens', title: 'Logo e foto', hint: 'As imagens do cartão e da página da loja.',
      fields: [
        { name: 'logo', label: 'Logo da loja', type: 'image', imageKind: 'logo', help: 'PNG, JPG ou WebP. Fundo claro funciona melhor.' },
        { name: 'img', label: 'Foto da loja', type: 'image', imageKind: 'photo', help: 'Fachada ou ambiente. Imagem horizontal fica melhor.' },
      ],
    },
  ],
  ARQUITETO: [
    {
      id: 'voce', title: 'Você', hint: 'Quem você é e o seu registro profissional.',
      fields: [
        { name: 'name', label: 'Nome profissional', type: 'text', placeholder: 'Como aparece no seu perfil' },
        { name: 'role', label: 'Formação', type: 'select', options: PROFESSIONAL_ROLES, placeholder: 'Escolha a formação' },
        { name: 'registryType', label: 'Conselho', type: 'select', options: REGISTRY_TYPES, placeholder: 'Conselho', half: true },
        { name: 'registryNumber', label: 'Número do registro', type: 'text', placeholder: 'Ex.: A123456-7', half: true },
      ],
    },
    {
      id: 'atuacao', title: 'Atuação', hint: 'O que você faz e onde atende.',
      fields: [
        { name: 'specialty', label: 'Especialidade', type: 'select', options: PROFESSIONAL_SPECIALTIES, placeholder: 'Escolha a especialidade' },
        { name: 'city', label: 'Cidade', type: 'text', placeholder: 'Belém', half: true },
        { name: 'uf', label: 'Estado', type: 'select', options: UFS, placeholder: 'UF', half: true },
        { name: 'description', label: 'Sobre você', type: 'textarea', placeholder: 'Conte sua trajetória, o estilo dos seus projetos e como gosta de trabalhar.', help: 'Mínimo de 40 caracteres.' },
      ],
    },
    {
      id: 'contato', title: 'Contato e fotos', hint: 'Como falam com você e as imagens do perfil.',
      fields: [
        { name: 'phone', label: 'Telefone ou WhatsApp', type: 'tel', placeholder: '(91) 90000-0000', half: true },
        { name: 'contactEmail', label: 'E-mail de contato', type: 'email', placeholder: 'voce@email.com', optional: true, half: true },
        { name: 'instagram', label: 'Instagram', type: 'text', placeholder: '@seuperfil', optional: true },
        { name: 'img', label: 'Sua foto', type: 'image', imageKind: 'photo', help: 'Rosto bem visível, de preferência quadrada.' },
        { name: 'cover', label: 'Foto de capa', type: 'image', imageKind: 'photo', help: 'Um projeto seu ou um ambiente. Imagem horizontal.' },
      ],
    },
  ],
};

export const COPY: Record<OnboardingType, { title: string; subtitle: string; review: string }> = {
  PARCEIRO: { title: 'Cadastre o seu estabelecimento', subtitle: 'Faltam poucos passos. Depois de enviar, a equipe G+ analisa o cadastro e libera o seu painel de parceiro.', review: 'Confira os dados do estabelecimento' },
  COLABORADOR: { title: 'Peça o seu acesso de colaborador', subtitle: 'Faltam poucos passos. Depois de enviar, a equipe G+ confere o seu vínculo e libera os benefícios.', review: 'Confira os seus dados' },
  LOJISTA: { title: 'Complete o cadastro da sua loja', subtitle: 'Faltam poucos passos para liberar o seu painel. Ao concluir, a loja entra na vitrine com o selo Verificado.', review: 'Confira os dados da loja' },
  ARQUITETO: { title: 'Complete o seu perfil profissional', subtitle: 'Faltam poucos passos para liberar o seu painel. Ao concluir, o perfil entra na vitrine com o selo Verificado.', review: 'Confira os dados do perfil' },
};

/** Valores iniciais vazios (menos o nome do arquiteto, que já vem do cadastro). */
export function emptyValues(type: OnboardingType, userName: string): Record<string, string> {
  const names = STEPS[type].flatMap((step) => step.fields.map((field) => field.name));
  const base = Object.fromEntries(names.map((name) => [name, '']));
  if (type === 'ARQUITETO' || type === 'COLABORADOR') base.name = userName;
  return base;
}
