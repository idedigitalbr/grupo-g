import { expect, test } from '@playwright/test';

/* Abas Empresas e contatos e Pós-venda do CRM: cadastro, ficha, filtros e gravação. */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('crm-tabs-reset')) { localStorage.clear(); sessionStorage.setItem('crm-tabs-reset', '1'); } });
});

test('arquiteto: cadastra empresa e pessoa, filtra e abre a ficha', async ({ page }) => {
  await page.goto('./painel/profissional/crm?aba=contatos');
  await expect(page.getByRole('tab', { name: 'Empresas e contatos' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('button', { name: 'Construtora Amazônia' })).toBeVisible();
  await page.getByRole('button', { name: /Novo contato/ }).click();
  await page.getByLabel('Nome completo').fill('Paula Nogueira');
  await page.getByLabel('E-mail').fill('paula-invalido');
  await page.getByRole('button', { name: /^Salvar/ }).click();
  await expect(page.getByRole('alert')).toContainText('e-mail válido');
  await page.getByLabel('E-mail').fill('paula@exemplo.com');
  await page.getByRole('button', { name: /^Salvar/ }).click();
  await expect(page.getByRole('button', { name: 'Paula Nogueira' })).toBeVisible();
  await page.getByRole('group', { name: 'Tipo de contato' }).getByRole('button', { name: 'Empresas' }).click();
  await expect(page.getByRole('button', { name: 'Paula Nogueira' })).toHaveCount(0);
  await page.getByRole('group', { name: 'Tipo de contato' }).getByRole('button', { name: 'Todos' }).click();
  await page.getByLabel('Buscar contatos').fill('paula');
  await page.getByRole('button', { name: 'Paula Nogueira' }).click();
  await expect(page.getByRole('dialog')).toContainText('paula@exemplo.com');
  await page.getByRole('button', { name: 'Remover', exact: true }).click();
  await page.getByRole('button', { name: 'Remover', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Paula Nogueira' })).toHaveCount(0);
});

test('quem veio do funil aparece e pode ser salvo na agenda', async ({ page }) => {
  await page.goto('./painel/profissional/crm?aba=contatos');
  await page.getByLabel('Buscar contatos').fill('Rafael');
  await page.getByRole('button', { name: 'Rafael Almeida' }).click();
  await expect(page.getByRole('dialog')).toContainText('Ainda não está na agenda');
  await page.getByRole('button', { name: 'Salvar na agenda' }).click();
  await page.getByLabel('Telefone ou WhatsApp').fill('(91) 98888-7777');
  await page.getByRole('button', { name: /^Salvar/ }).click();
  await expect(page.getByRole('row', { name: /Rafael Almeida/ })).toContainText('Na agenda');
  await page.reload();
  await page.getByLabel('Buscar contatos').fill('Rafael');
  await expect(page.getByRole('row', { name: /Rafael Almeida/ })).toContainText('(91) 98888-7777');
});

test('pós-venda: pede avaliação, registra nota e retorno e mantém depois de recarregar', async ({ page }) => {
  await page.goto('./painel/lojista/leads?aba=posvenda');
  const row = page.getByRole('row').filter({ hasText: 'A contatar' }).first();
  const id = (await row.locator('td').first().innerText()).trim();
  await row.getByRole('button', { name: 'Pedir avaliação' }).click();
  await expect(page.getByRole('row').filter({ hasText: id })).toContainText('Avaliação pedida');
  await page.getByRole('row').filter({ hasText: id }).getByRole('button', { name: 'Atualizar' }).click();
  await page.getByRole('radio', { name: '4 de 5' }).click();
  await page.getByLabel('Anotações').fill('Gostou do resultado');
  await page.getByRole('button', { name: /^Salvar/ }).click();
  await page.reload();
  const saved = page.getByRole('row').filter({ hasText: id });
  await expect(saved).toContainText('Avaliação recebida');
  await expect(saved.getByLabel('Nota 4 de 5')).toBeVisible();
  await page.getByRole('group', { name: 'Situação do pós-venda' }).getByRole('button', { name: 'A contatar' }).click();
  await expect(page.getByRole('row').filter({ hasText: id })).toHaveCount(0);
});

test('lojista: agenda e pós-venda da loja, anotação no card do funil', async ({ page }) => {
  await page.goto('./painel/lojista/leads?aba=contatos');
  await expect(page.getByRole('button', { name: 'Escritório Lima Arquitetura' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Construtora Amazônia' })).toHaveCount(0);
  await page.goto('./painel/lojista/leads');
  await page.getByRole('button', { name: /Mariana Costa/ }).first().click();
  await page.getByLabel('Anotações do card').fill('Ligar na segunda');
  await page.getByRole('button', { name: 'Salvar anotação' }).click();
  await page.keyboard.press('Escape');
  await page.reload();
  await page.getByRole('button', { name: /Mariana Costa/ }).first().click();
  await expect(page.getByLabel('Anotações do card')).toHaveValue('Ligar na segunda');
});
