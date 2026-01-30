const { Kafka } = require('kafkajs');
require('dotenv').config();

const kafka = new Kafka({
  clientId: 'dental-system',
  brokers: [process.env.KAFKA_BROKER || 'localhost:9092'],
  retry: {
    initialRetryTime: 100,
    retries: 8
  }
});

const producer = kafka.producer();
const consumer = kafka.consumer({ groupId: 'dental-group' });

// Producer'ı bağla
const connectProducer = async () => {
  try {
    await producer.connect();
    console.log('Kafka producer bağlandı');
  } catch (err) {
    console.error('Kafka producer bağlantı hatası:', err);
  }
};

// Consumer'ı bağla
const connectConsumer = async () => {
  try {
    await consumer.connect();
    console.log('Kafka consumer bağlandı');
  } catch (err) {
    console.error('Kafka consumer bağlantı hatası:', err);
  }
};

// Kafka bağlantısını başlat
(async () => {
  await connectProducer();
  await connectConsumer();
})();

module.exports = {
  kafka,
  producer,
  consumer,
  connectProducer,
  connectConsumer
}; 