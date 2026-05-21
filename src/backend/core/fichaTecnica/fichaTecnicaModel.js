/**
 * Allife - Core Logic (Model)
 * Responsável estritamente pela matemática e regras da Ficha Técnica.
 */

export class FichaCalculator {
    /**
     * Calcula as propriedades dinâmicas de um ingrediente individual.
     */
    static calculateIngredient(pb, fc, custoKg, macros100g) {
        const fator = parseFloat(fc) > 0 ? parseFloat(fc) : 1;
        const pesoBruto = parseFloat(pb) || 0;
        
        // Peso Líquido e Custo
        const pl = pesoBruto / fator;
        const custo = (pesoBruto / 1000) * (parseFloat(custoKg) || 0);
        
        // Fator multiplicador baseado em 100g
        const proporcao = pl / 100;

        return {
            pl: parseFloat(pl.toFixed(2)),
            custo: parseFloat(custo.toFixed(2)),
            kcal: parseFloat((proporcao * (macros100g?.calorias || 0)).toFixed(2)),
            proteinas: parseFloat((proporcao * (macros100g?.proteinas || 0)).toFixed(2)),
            carboidratos: parseFloat((proporcao * (macros100g?.carboidratos || 0)).toFixed(2)),
            gorduras: parseFloat((proporcao * (macros100g?.gorduras || 0)).toFixed(2)),
            fibras: parseFloat((proporcao * (macros100g?.fibras || 0)).toFixed(2))
        };
    }

    /**
     * Consolida os somatórios financeiros e calóricos de toda a ficha técnica.
     */
    static calculateTotals(ingredientes, rendimento) {
        const divisor = parseInt(rendimento) > 0 ? parseInt(rendimento) : 1;
        
        const totals = ingredientes.reduce((acc, ing) => {
            acc.custo += ing.custo || 0;
            acc.kcal += ing.kcal || 0;
            acc.proteinas += ing.proteinas || 0;
            acc.carboidratos += ing.carboidratos || 0;
            acc.gorduras += ing.gorduras || 0;
            acc.fibras += ing.fibras || 0;
            return acc;
        }, { custo: 0, kcal: 0, proteinas: 0, carboidratos: 0, gorduras: 0, fibras: 0 });

        return {
            totalCusto: totals.custo,
            custoPorcao: totals.custo / divisor,
            totalKcal: totals.kcal,
            totalProteinas: totals.proteinas,
            totalCarboidratos: totals.carboidratos,
            totalGorduras: totals.gorduras,
            totalFibras: totals.fibras
        };
    }
}