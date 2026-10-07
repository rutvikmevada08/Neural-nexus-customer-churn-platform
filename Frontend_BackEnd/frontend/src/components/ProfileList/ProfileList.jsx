import { money, parseFeatures } from "../../utils/customers";
import styles from "./ProfileList.module.css";

const GROUPS = [
  { title: "Account", fields: [
    ["Tenure_Months", "Tenure", (v) => `${v} months`],
    ["ContractType", "Contract"],
    ["PlanType", "Plan"],
    ["InternetType", "Internet"],
    ["MonthlyCharges", "Monthly value", (v) => money(Number(v))],
    ["PaymentMethod", "Payment method"],
    ["AutoPay", "AutoPay"],
    ["CustomerSatisfactionScore", "Satisfaction", (v) => `${v} / 5`],
  ]},
  { title: "Customer", fields: [
    ["Age", "Age"],
    ["Gender", "Gender"],
    ["MaritalStatus", "Marital status"],
    ["Dependents", "Dependents"],
    ["Occupation", "Occupation"],
    ["IncomeGroup", "Income group"],
    ["Region", "Region"],
    ["CityType", "City type"],
  ]},
  { title: "Add-ons", fields: [
    ["VoicePlan", "Voice"],
    ["SMSPlan", "SMS"],
    ["OTTSubscription", "OTT"],
    ["InternationalCalling", "International calling"],
    ["FamilyPlan", "Family plan"],
  ]},
];

/** Customer attributes from the stored feature set, grouped for scanning. Renders nothing if unavailable. */
export default function ProfileList({ customer }) {
  const f = parseFeatures(customer);
  const groups = GROUPS.map((g) => ({
    ...g,
    rows: g.fields.filter(([key]) => f[key] !== undefined && f[key] !== null && f[key] !== ""),
  })).filter((g) => g.rows.length);

  if (!groups.length) return null;

  return (
    <section className={styles.card} aria-label="Customer profile">
      <h2 className={styles.sectionTitle}>Customer profile</h2>
      {groups.map((g) => (
        <div key={g.title} className={styles.group}>
          <h3 className={styles.groupTitle}>{g.title}</h3>
          <dl className={styles.list}>
            {g.rows.map(([key, label, fmt]) => (
              <div key={key} className={styles.row}>
                <dt>{label}</dt>
                <dd>{fmt ? fmt(f[key]) : String(f[key])}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </section>
  );
}
