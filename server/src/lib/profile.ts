import { z } from 'zod';
import type { Actor } from '@/lib/actor';
import { badRequest } from '@/lib/errors';
import { OFFER_MONTHS, PARTNER_CATEGORIES, UFS } from '@/lib/onboarding';

/*
 * Edição do perfil público pelo próprio dono (arquiteto).
 *
 * O dono só enxerga e altera o registro dele (regra `own` em collections.ts). Aqui entra a segunda trava:
 * o dono só pode mexer nos campos de apresentação. Pontos, estrelas, nota, número de projetos e situação do
 * cadastro continuam sendo da equipe G+ (administração). Imagens só nos formatos aceitos (nada de javascript:).
 */

type Data = Record<string, unknown>;

/** Foto enviada pelo site (data URL pequena), arquivo do servidor (https ou localhost em testes) ou caminho do próprio site. */
const IMAGE_RE = /^(data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+|https:\/\/[^\s"'<>]+|http:\/\/localhost(:\d+)?\/api\/v1\/files\/[a-f0-9]{32}|\/[\w./-]+|assets\/[\w./-]+)$/;
const image = (label: string) => z.string().trim().max(180_000, `${label}: imagem grande demais.`).regex(IMAGE_RE, `${label}: use PNG, JPG ou WebP.`);

const plain = (label: string, min: number, max: number) => z.string().trim().min(min, `${label}: mínimo de ${min} caracteres.`).max(max, `${label}: passou de ${max} caracteres.`);
const phone = z.string().trim().refine((v) => v === '' || (v.replace(/\D/g, '').length >= 10 && v.replace(/\D/g, '').length <= 13), 'Telefone: informe com DDD.');
const email = z.string().trim().max(120).regex(/^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'E-mail inválido.');
const instagram = z.string().trim().max(40).regex(/^$|^@?[\w.]{1,30}$/, 'Instagram inválido (ex.: @meuperfil).');
const place = z.string().trim().max(80).refine((v) => { const [city, uf, ...rest] = v.split(' · '); return !rest.length && city.length >= 2 && (UFS as readonly string[]).includes(uf); }, 'Cidade: use "Cidade · UF".');

/** Campos que o arquiteto pode editar no próprio perfil. */
export const PROFESSIONAL_EDITABLE = {
  name: plain('Nome', 2, 80),
  role: plain('Formação', 2, 60), // o formulário oferece a lista, mas os perfis já cadastrados têm outros textos (ex.: "Arquiteta e urbanista")
  specialty: plain('Especialidades', 2, 140),
  description: plain('Sobre', 40, 600),
  about: z.string().trim().max(1500, 'História: passou de 1500 caracteres.'),
  services: z.array(z.object({ title: plain('Serviço', 2, 80), note: z.string().trim().max(200, 'Descrição do serviço: passou de 200 caracteres.') }).strict()).max(12, 'No máximo 12 serviços.'),
  place,
  phone,
  contactEmail: email,
  instagram,
  cau: plain('Registro', 2, 60),
  img: image('Foto'),
  cover: image('Capa'),
} as const;

/** Campos que o parceiro pode editar no cadastro do próprio estabelecimento. A situação (status), os números e a origem são da equipe G+. */
export const PARTNER_EDITABLE = {
  name: plain('Nome', 2, 80),
  category: z.enum(PARTNER_CATEGORIES, { error: 'Categoria: escolha uma da lista.' }),
  description: plain('Sobre', 40, 600),
  rep: plain('Responsável', 2, 80),
  phone,
  contactEmail: email,
  instagram,
  address: plain('Endereço', 5, 160),
  place,
  logo: image('Logo'),
  img: image('Foto'),
  offerName: plain('Vantagem', 3, 80),
  offerRule: plain('Regra da vantagem', 20, 300),
  offerMonths: z.enum(OFFER_MONTHS, { error: 'Validade: escolha 3, 6 ou 12 meses.' }),
} as const;

/** Campos que o colaborador pode editar no próprio cadastro. O vínculo aprovado (status) é da equipe G+. */
export const EMPLOYEE_EDITABLE = {
  name: plain('Nome', 2, 80),
  company: plain('Empresa', 2, 80),
  jobTitle: plain('Cargo ou setor', 2, 60),
  corporateEmail: z.string().trim().max(120).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'E-mail inválido.'),
  phone,
  employeeId: z.string().trim().max(30, 'Matrícula: passou de 30 caracteres.'),
} as const;

const professionalPatch = z.object(PROFESSIONAL_EDITABLE).partial().strict();

/** Projeto do portfólio: o dono é o arquiteto que criou; o vínculo com o perfil é gravado pelo servidor. */
export const PORTFOLIO_EDITABLE = {
  title: plain('Título', 2, 100),
  category: plain('Categoria', 2, 40),
  year: z.union([z.string().trim().regex(/^\d{4}$/, 'Ano inválido.'), z.number().int().min(1900).max(2100).transform(String)]),
  description: z.string().trim().max(600, 'Descrição: passou de 600 caracteres.'),
  image: image('Imagem do projeto'),
} as const;
const portfolioPatch = z.object({ ...PORTFOLIO_EDITABLE, professionalId: z.string().max(120) }).partial().passthrough();

function firstMessage(error: z.ZodError): string {
  const issue = error.issues[0];
  if (issue?.code === 'unrecognized_keys') return `Campo não editável pelo dono do perfil: ${issue.keys.join(', ')}.`;
  return issue?.message ?? 'Confira os dados do perfil.';
}

/**
 * Passa pelo filtro todo salvamento feito por quem não é administração.
 * Devolve os dados que podem ser gravados, ou `null` quando a coleção não tem regra extra.
 */
export function sanitizeOwnerWrite(actor: Actor, collection: string, data: Data, current: Data | null): Data | null {
  if (actor.role === 'ADMIN') return null;
  if (collection === 'professionals') {
    const parsed = professionalPatch.safeParse(data);
    if (!parsed.success) throw badRequest(firstMessage(parsed.error), parsed.error.issues);
    return parsed.data;
  }
  if (collection === 'partners' && actor.role === 'PARCEIRO') {
    const parsed = z.object(PARTNER_EDITABLE).partial().strict().safeParse(data);
    if (!parsed.success) throw badRequest(firstMessage(parsed.error), parsed.error.issues);
    return parsed.data;
  }
  if (collection === 'employees' && actor.role === 'COLABORADOR') {
    const parsed = z.object(EMPLOYEE_EDITABLE).partial().strict().safeParse(data);
    if (!parsed.success) throw badRequest(firstMessage(parsed.error), parsed.error.issues);
    return parsed.data;
  }
  if (collection === 'portfolioProjects' && actor.role === 'ARQUITETO') {
    const parsed = portfolioPatch.safeParse(data);
    if (!parsed.success) throw badRequest(firstMessage(parsed.error), parsed.error.issues);
    const own = actor.professionalSlug ?? null;
    const before = typeof current?.professionalId === 'string' ? current.professionalId : null;
    // o vínculo com o perfil nunca vem do navegador: é sempre o perfil da conta (ou o que o registro já tinha)
    return { ...data, ...parsed.data, professionalId: before ?? own };
  }
  return null;
}
