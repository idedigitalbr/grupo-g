import { z } from 'zod';
import type { ImageKind } from '../lib/prepareImage';

/*
 * Cadastro obrigatório do primeiro acesso (arquiteto e lojista).
 * As listas e as regras espelham o servidor (server/src/lib/onboarding.ts), que valida de novo e é quem manda.
 */
export type OnboardingType = 'ARQUITETO' | 'LOJISTA';

export const STORE_SEGMENTS = ['Móveis e planejados', 'Revestimentos', 'Pedras e mármores', 'Decoração', 'Iluminação', 'Vidros e esquadrias', 'Construção', 'Paisagismo'];
export const PROFESSIONAL_ROLES = ['Arquiteto(a) e urbanista', 'Designer de interiores', 'Paisagista', 'Engenheiro(a) civil', 'Designer de mobiliário', 'Técnico(a) em edificações'];
export const PROFESSIONAL_SPECIALTIES = ['Residencial', 'Comercial', 'Interiores', 'Reforma e retrofit', 'Paisagismo', 'Iluminação e luminotécnica', 'Consultoria'];
export const REGISTRY_TYPES = ['CAU', 'CREA', 'CFT', 'Outro'];
export const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];

export type FieldDef = {
  name: string;
  label: string;
  type: 'text' | 'tel' | 'email' | 'textarea' | 'select' | 'image';
  placeholder?: string;
  help?: string;
  options?: string[];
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

export const SCHEMAS = { LOJISTA: storeSchema, ARQUITETO: professionalSchema } as const;

export const STEPS: Record<OnboardingType, StepDef[]> = {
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
  LOJISTA: { title: 'Complete o cadastro da sua loja', subtitle: 'Faltam poucos passos para liberar o seu painel. Ao concluir, a loja entra na vitrine com o selo Verificado.', review: 'Confira os dados da loja' },
  ARQUITETO: { title: 'Complete o seu perfil profissional', subtitle: 'Faltam poucos passos para liberar o seu painel. Ao concluir, o perfil entra na vitrine com o selo Verificado.', review: 'Confira os dados do perfil' },
};

/** Valores iniciais vazios (menos o nome do arquiteto, que já vem do cadastro). */
export function emptyValues(type: OnboardingType, userName: string): Record<string, string> {
  const names = STEPS[type].flatMap((step) => step.fields.map((field) => field.name));
  const base = Object.fromEntries(names.map((name) => [name, '']));
  if (type === 'ARQUITETO') base.name = userName;
  return base;
}
