import { PlansCarousel } from "@/components/public/plans-carousel";
import type { Plan } from "@/types/plans";

const currency = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });

type PlansSectionProps = Readonly<{
  installationBenefitsText: string | null;
  installationPriceUncertain?: boolean;
  installationPrice: number | null;
  installationInstallmentCount: number | null;
  installationInstallmentPrice: number | null;
  plans: Plan[];
  unavailable: boolean;
  whatsapp: string | null;
}>;

export function PlansSection({ installationPriceUncertain, installationBenefitsText, installationInstallmentCount, installationInstallmentPrice, installationPrice, plans, unavailable, whatsapp }: PlansSectionProps) {
  const now = new Date();
  const hasInstallments =
    installationInstallmentCount !== null &&
    Number.isInteger(installationInstallmentCount) &&
    installationInstallmentCount > 0 &&
    installationInstallmentPrice !== null &&
    Number.isFinite(installationInstallmentPrice) &&
    installationInstallmentPrice >= 0;
  return (
    <section className="scroll-mt-20 bg-[linear-gradient(135deg,#EDF3FA_0%,#D5E2F0_65%,#B9CCE0_100%)] py-16 sm:py-20" id="planes" aria-labelledby="plans-title">
      <div className="public-container">
        <div className="max-w-3xl">
          <p className="text-xs font-black tracking-[0.18em] text-home-accent-strong uppercase">Planes de Internet</p>
          <h2 className="public-heading mt-3" id="plans-title">Una conexión para cada necesidad</h2>
          <p className="mt-5 text-lg leading-8 text-slate-600">Elegí la velocidad que acompaña tus actividades.</p>
        </div>
        {unavailable ? (
          <p className="public-empty-state mt-8 p-5 sm:p-6" role="status">Los planes no están disponibles temporalmente. <a className="font-bold underline" href="#contacto">Consultanos por los planes disponibles.</a></p>
        ) : plans.length === 0 ? (
          <p className="public-empty-state mt-8 p-5 sm:p-6">Estamos actualizando nuestros planes disponibles.</p>
        ) : (
          <PlansCarousel now={now.toISOString()} plans={plans} whatsapp={whatsapp} />
        )}
        {(installationPrice !== null || installationBenefitsText) && (
          <div className="mt-5 text-sm leading-6 text-slate-600 sm:text-base">
            {installationPrice !== null && (
              <div className="max-w-xl rounded-2xl border border-[#B9CCE0] bg-white p-4 sm:p-5">
                <p className="text-xs font-black tracking-[0.18em] text-[#1E3250] uppercase">Instalación</p>
                <p className="mt-1 text-3xl font-black tracking-tight text-[#1E3250] sm:text-4xl">
                  {currency.format(installationPrice)}
                </p>
                {installationPriceUncertain && <p className="mt-2 text-xs">Precio sujeto a confirmación comercial.</p>}
                {hasInstallments && (
                  <p className="mt-3 inline-flex rounded-full bg-[#EDF3FA] px-3 py-1.5 text-sm font-bold text-[#1E3250] sm:text-base">
                    También disponible en {installationInstallmentCount} cuotas de {currency.format(installationInstallmentPrice)}
                  </p>
                )}
              </div>
            )}
            {installationBenefitsText && <p className="mt-3 max-w-xl">{installationBenefitsText}</p>}
          </div>
        )}
        {installationPrice === null && (
          <p className="mt-3 text-sm font-extrabold text-slate-700">Consultá el costo de instalación.</p>
        )}
      </div>
    </section>
  );
}
