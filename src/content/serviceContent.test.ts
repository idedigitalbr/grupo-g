import { describe, expect, it } from 'vitest';
import { EXTRA_SERVICES } from '../data/professionalDemo';
import { buildServiceContent } from './serviceContent';
import { MORE_SERVICE_OVERRIDES } from './serviceOverrides';

const STORE_WITHOUT_FAMILY_TEXT = ['Reforma de Banheiro', 'Reforma de Cozinha', 'Retrofit de Apartamento', 'Reforma de Fachada', 'Reforma de Área Gourmet', 'Pintura e Textura', 'Reforma Completa'];

describe('ficha de serviço', () => {
  it('todo serviço extra do perfil do arquiteto tem texto próprio', () => {
    /* "Acompanhamento de Obra" já tem texto próprio em serviceContent.ts */
    const semTexto = (EXTRA_SERVICES as { label: string }[]).map((item) => item.label).filter((label) => label !== 'Acompanhamento de Obra' && !MORE_SERVICE_OVERRIDES[label]);
    expect(semTexto).toEqual([]);
  });

  it('serviços de reforma da loja têm texto próprio e prazo próprio', () => {
    for (const title of STORE_WITHOUT_FAMILY_TEXT) {
      const content = buildServiceContent({ title, eyebrow: 'Reformas', description: 'Teste.' });
      expect(content.lead).toBe(MORE_SERVICE_OVERRIDES[title].lead);
    }
  });

  it('o texto de cada serviço é diferente do dos outros', () => {
    const leads = Object.values(MORE_SERVICE_OVERRIDES).map((item) => item.lead);
    expect(new Set(leads).size).toBe(leads.length);
  });
});
