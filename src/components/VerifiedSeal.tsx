import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import './verified-seal.css';

/**
 * Selo "Verificado": a loja ou o arquiteto tem uma conta real no banco (o servidor calcula, ver `_meta.verified`).
 * Discreto, dourado, com a dica "Conta verificada" ao passar o mouse, tocar ou focar com o teclado.
 */
export default function VerifiedSeal({ className = '', size = 15 }: { className?: string; size?: number }) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className={`gp-verified-seal ${className}`.trim()} role="img" aria-label="Conta verificada" tabIndex={0} data-testid="verified-seal" style={{ width: size, height: size }}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path fill="currentColor" d="m12 1.8 2.5 1.9 3.1-.2.9 3 2.6 1.7-1 3 1 2.9-2.6 1.8-.9 3-3.1-.2L12 22.2l-2.5-1.9-3.1.2-.9-3-2.6-1.8 1-2.9-1-3 2.6-1.7.9-3 3.1.2Z" />
              <path d="m8.3 12.2 2.4 2.4 5-5" fill="none" stroke="#0E0D0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </TooltipTrigger>
        <TooltipContent>Conta verificada</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
