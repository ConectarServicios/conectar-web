import { Info, Wrench } from "lucide-react";
import styles from "./plans-section.module.css";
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
          <p className="public-eyebrow text-xs font-black tracking-[0.18em] uppercase">Planes de Internet</p>
          <h2 className="public-heading mt-3" id="plans-title"><span className={styles.headingLead}>Una conexión para</span><span className={styles.headingAccent}>cada necesidad.</span></h2>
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
          <aside className={styles.installation} aria-labelledby="installation-title">
            <div className={`${styles.installationColumns} ${installationPrice !== null ? hasInstallments ? styles.threeColumns : styles.twoColumns : ""}`}>
              <div className={styles.installationIntro}>
                <Wrench aria-hidden="true" size={28} strokeWidth={1.75} />
                <div>
                  <p className={styles.installationLabel}>Instalación</p>
                  <h3 id="installation-title">Empezá a conectarte.</h3>
                </div>
              </div>
              {installationPrice !== null && (
                <>
                  <div>
                    <p className={styles.paymentLabel}>Pago único</p>
                    <p className={styles.installationAmount}>{currency.format(installationPrice)}</p>
                    <p className={styles.paymentPeriod}>Por instalación</p>
                    {installationPriceUncertain && <p className="mt-2 text-xs text-slate-600">Precio sujeto a confirmación comercial.</p>}
                  </div>
                  {hasInstallments && (
                    <div>
                      <p className={styles.paymentLabel}>Pago en cuotas <span className={styles.installmentCount}>{installationInstallmentCount} cuotas</span></p>
                      <p className={styles.installationAmount}>{currency.format(installationInstallmentPrice)}</p>
                      <p className={styles.paymentPeriod}>Por cuota</p>
                    </div>
                  )}
                </>
              )}
            </div>
            {installationBenefitsText && (
              <div className={styles.installationNote}>
                <Info aria-hidden="true" size={20} strokeWidth={1.75} />
                <p>{installationBenefitsText}</p>
              </div>
            )}
          </aside>
        )}

        {installationPrice === null && (
          <p className="mt-3 text-sm font-extrabold text-slate-700">Consultá el costo de instalación.</p>
        )}
      </div>
    </section>
  );
}
