const db = require('../config/db');

const dosageTableModel = {

    getAllDosageTables: async () => {
        const { rows } = await db.query(`
        SELECT dt.*,
                u.first_name || ' ' || u.last_name AS created_by_name,
                (
                SELECT json_agg(
                    json_build_object(
                    'id', dtar.id,
                    'age_min', dtar.age_min,
                    'age_max', dtar.age_max,
                    'dose', dtar.dose,
                    'max_daily_dose', dtar.max_daily_dose,
                    'frequency', dtar.frequency,
                    'notes', dtar.notes
                    )
                )
                FROM dosage_table_age_ranges dtar
                WHERE dtar.dosage_table_id = dt.id
                ) AS age_ranges
        FROM dosage_tables dt
        LEFT JOIN users u ON dt.created_by = u.id
        WHERE dt.is_active = true
        ORDER BY dt.medication_name
        `);

        return rows.map(table => ({
        ...table,
        frequencies: table.frequencies || [],
        age_ranges: table.age_ranges || []
        }));
    },

    getDosageTableById: async (id) => {
        const { rows } = await db.query(`
        SELECT dt.*,
                u.first_name || ' ' || u.last_name AS created_by_name,
                (
                SELECT json_agg(
                    json_build_object(
                    'id', dtar.id,
                    'age_min', dtar.age_min,
                    'age_max', dtar.age_max,
                    'dose', dtar.dose,
                    'max_daily_dose', dtar.max_daily_dose,
                    'frequency', dtar.frequency,
                    'notes', dtar.notes
                    )
                )
                FROM dosage_table_age_ranges dtar
                WHERE dtar.dosage_table_id = dt.id
                ) AS age_ranges
        FROM dosage_tables dt
        LEFT JOIN users u ON dt.created_by = u.id
        WHERE dt.id = $1 AND dt.is_active = true
        `, [id]);

        if (rows.length === 0) return null;

        return {
        ...rows[0],
        frequencies: rows[0].frequencies || [],
        age_ranges: rows[0].age_ranges || []
        };
    },

    getDosageTableByMedication: async (medicationName) => {
        const { rows } = await db.query(`
        SELECT dt.*,
                u.first_name || ' ' || u.last_name AS created_by_name,
                (
                SELECT json_agg(
                    json_build_object(
                    'id', dtar.id,
                    'age_min', dtar.age_min,
                    'age_max', dtar.age_max,
                    'dose', dtar.dose,
                    'max_daily_dose', dtar.max_daily_dose,
                    'frequency', dtar.frequency,
                    'notes', dtar.notes
                    )
                )
                FROM dosage_table_age_ranges dtar
                WHERE dtar.dosage_table_id = dt.id
                ) AS age_ranges
        FROM dosage_tables dt
        LEFT JOIN users u ON dt.created_by = u.id
        WHERE dt.medication_name = $1 AND dt.is_active = true
        LIMIT 1
        `, [medicationName]);

        if (rows.length === 0) return null;

        return {
        ...rows[0],
        frequencies: rows[0].frequencies || [],
        age_ranges: rows[0].age_ranges || []
        };
    },

  // Yeni doz tablosu oluştur
  createDosageTable: async (data, userId) => {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      const {
        medication_name,
        dosage_type,
        min_dose,
        max_dose,
        unit,
        min_age,
        max_age,
        min_weight,
        max_weight,
        frequencies,
        default_frequency,
        duration,
        notes,
        contraindications,
        warnings,
        age_ranges
      } = data;

      // Ana tablo kaydı
      const [result] = await connection.query(`
        INSERT INTO dosage_tables (
          medication_name, dosage_type, min_dose, max_dose, unit,
          min_age, max_age, min_weight, max_weight, frequencies,
          default_frequency, duration, notes, contraindications,
          warnings, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        medication_name,
        dosage_type,
        min_dose || null,
        max_dose || null,
        unit,
        min_age || null,
        max_age || null,
        min_weight || null,
        max_weight || null,
        JSON.stringify(frequencies || []),
        default_frequency,
        duration,
        notes || null,
        contraindications || null,
        warnings || null,
        userId
      ]);

      const dosageTableId = result.insertId;

      // Yaş aralıkları varsa ekle
      if (age_ranges && age_ranges.length > 0) {
        for (const range of age_ranges) {
          await connection.query(`
            INSERT INTO dosage_table_age_ranges (
              dosage_table_id, age_min, age_max, dose,
              max_daily_dose, frequency, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
          `, [
            dosageTableId,
            range.age_min,
            range.age_max || null,
            range.dose,
            range.max_daily_dose || null,
            range.frequency,
            range.notes || null
          ]);
        }
      }

      await connection.commit();
      return dosageTableId;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  // Doz tablosu güncelle
  updateDosageTable: async (id, data) => {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      const {
        medication_name,
        dosage_type,
        min_dose,
        max_dose,
        unit,
        min_age,
        max_age,
        min_weight,
        max_weight,
        frequencies,
        default_frequency,
        duration,
        notes,
        contraindications,
        warnings,
        age_ranges
      } = data;

      // Ana tabloyu güncelle
      await connection.query(`
        UPDATE dosage_tables SET
          medication_name = ?,
          dosage_type = ?,
          min_dose = ?,
          max_dose = ?,
          unit = ?,
          min_age = ?,
          max_age = ?,
          min_weight = ?,
          max_weight = ?,
          frequencies = ?,
          default_frequency = ?,
          duration = ?,
          notes = ?,
          contraindications = ?,
          warnings = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [
        medication_name,
        dosage_type,
        min_dose || null,
        max_dose || null,
        unit,
        min_age || null,
        max_age || null,
        min_weight || null,
        max_weight || null,
        JSON.stringify(frequencies || []),
        default_frequency,
        duration,
        notes || null,
        contraindications || null,
        warnings || null,
        id
      ]);

      // Eski yaş aralıklarını sil
      await connection.query('DELETE FROM dosage_table_age_ranges WHERE dosage_table_id = ?', [id]);

      // Yeni yaş aralıklarını ekle
      if (age_ranges && age_ranges.length > 0) {
        for (const range of age_ranges) {
          await connection.query(`
            INSERT INTO dosage_table_age_ranges (
              dosage_table_id, age_min, age_max, dose,
              max_daily_dose, frequency, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
          `, [
            id,
            range.age_min,
            range.age_max || null,
            range.dose,
            range.max_daily_dose || null,
            range.frequency,
            range.notes || null
          ]);
        }
      }

      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  // Doz tablosunu sil (soft delete)
  deleteDosageTable: async (id) => {
    const [result] = await db.query(
      'UPDATE dosage_tables SET is_active = false WHERE id = ?',
      [id]
    );
    return result.affectedRows > 0;
  },

  // Doz hesapla
  calculateDosage: async (medicationName, weight, age, height) => {
    const table = await dosageTableModel.getDosageTableByMedication(medicationName);
    
    if (!table) {
      throw new Error('Bu ilaç için doz tablosu bulunamadı');
    }

    let calculation = {};

    // Yaş kontrolü
    if (table.min_age && age && age < table.min_age) {
      throw new Error(`Bu ilaç ${table.min_age} yaş altı için uygun değildir`);
    }

    if (table.max_age && age && age > table.max_age) {
      throw new Error(`Bu ilaç ${table.max_age} yaş üstü için uygun değildir`);
    }

    // Kilo kontrolü
    if (table.min_weight && weight < table.min_weight) {
      throw new Error(`Bu ilaç ${table.min_weight} kg altı için uygun değildir`);
    }

    if (table.max_weight && weight > table.max_weight) {
      throw new Error(`Bu ilaç ${table.max_weight} kg üstü için uygun değildir`);
    }

    // Yaş bazlı hesaplama
    if (table.dosage_type === 'age-based' && age && table.age_ranges && table.age_ranges.length > 0) {
      const ageRange = table.age_ranges.find(r => 
        age >= r.age_min && (r.age_max === null || age <= r.age_max)
      );

      if (ageRange) {
        calculation = {
          type: 'age-based',
          dose: `${ageRange.dose} ${table.unit}`,
          max_daily_dose: ageRange.max_daily_dose ? `${ageRange.max_daily_dose} ${table.unit}` : null,
          frequency: ageRange.frequency || table.default_frequency,
          duration: table.duration,
          notes: ageRange.notes || table.notes,
          age_range: `${ageRange.age_min}-${ageRange.age_max || '+'} yaş`
        };
      } else {
        throw new Error('Bu yaş için uygun doz aralığı bulunamadı');
      }
    }
    // Kilo bazlı hesaplama
    else if (table.dosage_type === 'weight-based' && table.min_dose && table.max_dose) {
      const minDoseCalc = (table.min_dose * weight).toFixed(2);
      const maxDoseCalc = (table.max_dose * weight).toFixed(2);
      const recommendedDose = ((parseFloat(table.min_dose) + parseFloat(table.max_dose)) / 2 * weight).toFixed(2);

      calculation = {
        type: 'weight-based',
        min_dose: `${minDoseCalc} ${table.unit}`,
        recommended_dose: `${recommendedDose} ${table.unit}`,
        max_dose: `${maxDoseCalc} ${table.unit}`,
        frequency: table.default_frequency,
        frequencies: table.frequencies,
        duration: table.duration,
        notes: table.notes,
        calculation_base: `${table.min_dose}-${table.max_dose} ${table.unit} x ${weight} kg`
      };
    }
    // Sabit doz
    else if (table.dosage_type === 'fixed') {
      calculation = {
        type: 'fixed',
        dose: `${table.min_dose} ${table.unit}`,
        frequency: table.default_frequency,
        frequencies: table.frequencies,
        duration: table.duration,
        notes: table.notes
      };
    }

    return {
      medication: medicationName,
      patient_info: { weight, age, height },
      calculation,
      contraindications: table.contraindications,
      warnings: table.warnings
    };
  }
};

module.exports = dosageTableModel;