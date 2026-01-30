const { getFailedTransactions } = require('../models/TransactionLog');
const { retryTransaction } = require('./enabizAdapter');

const MAX_RETRY_COUNT = 3;

const processFailedTransactions = async () => {
  try {
    console.log('[RetryWorker] Başarısız transaction\'lar kontrol ediliyor...');

    const failedTransactions = await getFailedTransactions(MAX_RETRY_COUNT);

    if (failedTransactions.length === 0) {
      console.log('[RetryWorker] Retry edilecek transaction bulunamadı.');
      return {
        processed: 0,
        successful: 0,
        failed: 0
      };
    }

    console.log(`[RetryWorker] ${failedTransactions.length} adet transaction retry edilecek.`);

    const results = {
      processed: failedTransactions.length,
      successful: 0,
      failed: 0
    };

    // Her transaction için retry yap
    for (const transaction of failedTransactions) {
      try {
        console.log(`[RetryWorker] Transaction retry: ${transaction.transaction_id} (Retry #${transaction.retry_count + 1})`);

        const result = await retryTransaction(transaction.transaction_id);

        if (result.success) {
          results.successful++;
          console.log(`✅ [RetryWorker] Transaction ${transaction.transaction_id} başarılı`);
        } else {
          results.failed++;
          console.warn(`⚠️ [RetryWorker] Transaction ${transaction.transaction_id} başarısız: ${result.message}`);
        }

        // API rate limit için kısa bekleme
        await new Promise(resolve => setTimeout(resolve, 500));

      } catch (error) {
        results.failed++;
        console.error(`❌ [RetryWorker] Transaction ${transaction.transaction_id} retry hatası:`, error.message);
      }
    }

    console.log(`[RetryWorker] İşlem tamamlandı. Başarılı: ${results.successful}, Başarısız: ${results.failed}`);

    return results;

  } catch (error) {
    console.error('[RetryWorker] processFailedTransactions hatası:', error);
    throw error;
  }
};

const startRetryWorker = (intervalMinutes = 5) => {
  console.log(`[RetryWorker] Periyodik retry worker başlatıldı. Interval: ${intervalMinutes} dakika`);

  setInterval(async () => {
    try {
      await processFailedTransactions();
    } catch (error) {
      console.error('[RetryWorker] Periyodik retry hatası:', error);
    }
  }, intervalMinutes * 60 * 1000);
};

module.exports = {
  processFailedTransactions,
  startRetryWorker
};