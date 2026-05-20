
/**
 * Allife - Core Logic
 * Responsável por cálculos, modelos de dados e mocks.
 */

// Banco de dados simulado (Imutável)
export const FoodDatabase = [
    { id: 1, nome: "Arroz Integral", fc: 1.15, custoKg: 8.50, kcal100g: 130 },
    { id: 2, nome: "Feijão Preto", fc: 1.05, custoKg: 9.00, kcal100g: 77 },
    { id: 3, nome: "Patinho Bovino", fc: 1.20, custoKg: 38.00, kcal100g: 219 },
    { id: 4, nome: "Cebola Branca", fc: 1.10, custoKg: 4.20, kcal100g: 40 }
];

export class FichaCalculator {
    /**
     * Engine de cálculo centralizada
     * PL = PB / FC
     */
    static calculateIngredient(pb, fc, custoKg, kcal100g) {
        const pl = pb / (fc || 1);
        const custo = (pb / 1000) * (custoKg || 0);
        const kcal = (pl / 100) * (kcal100g || 0);

        return {
            pl: parseFloat(pl.toFixed(2)),
            custo: parseFloat(custo.toFixed(2)),
            kcal: parseFloat(kcal.toFixed(2))
        };
    }

    static calculateTotals(ingredientes, rendimento) {
        const totals = ingredientes.reduce((acc, curr) => {
            acc.custo += curr.custo;
            acc.kcal += curr.kcal;
            return acc;
        }, { custo: 0, kcal: 0 });

        return {
            totalCusto: totals.custo,
            custoPorcao: totals.custo / (rendimento || 1),
            totalKcal: totals.kcal
        };
    }
}