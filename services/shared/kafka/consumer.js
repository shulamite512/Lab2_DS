// Shared Kafka Consumer Utility
// Used by Owner Service and Traveler Service to consume events

const { Kafka } = require('kafkajs');

class KafkaConsumer {
  constructor(groupId, topics) {
    this.kafka = new Kafka({
      clientId: 'airbnb-clone',
      brokers: [process.env.KAFKA_BROKER || 'localhost:9092'],
      retry: {
        initialRetryTime: 100,
        retries: 8
      }
    });

    this.consumer = this.kafka.consumer({
      groupId,
      sessionTimeout: 30000,
      heartbeatInterval: 3000
    });

    this.topics = topics;
    this.isConnected = false;
    this.messageHandlers = {};
  }

  async connect() {
    try {
      await this.consumer.connect();
      this.isConnected = true;
      console.log(`✅ Kafka Consumer connected (Group: ${this.consumer.groupId})`);
    } catch (error) {
      console.error('❌ Kafka Consumer connection failed:', error);
      throw error;
    }
  }

  async disconnect() {
    if (this.isConnected) {
      await this.consumer.disconnect();
      this.isConnected = false;
      console.log('🔌 Kafka Consumer disconnected');
    }
  }

  /**
   * Register a message handler for a specific topic
   * @param {string} topic - The topic name
   * @param {Function} handler - The handler function (async)
   */
  onMessage(topic, handler) {
    this.messageHandlers[topic] = handler;
  }

  /**
   * Start consuming messages
   */
  async startConsuming() {
    try {
      if (!this.isConnected) {
        await this.connect();
      }

      // Subscribe to all topics
      for (const topic of this.topics) {
        await this.consumer.subscribe({ topic, fromBeginning: false });
        console.log(`📥 [Kafka] Subscribed to topic: ${topic}`);
      }

      // Run the consumer
      await this.consumer.run({
        eachMessage: async ({ topic, partition, message }) => {
          try {
            const value = message.value.toString();
            const data = JSON.parse(value);
            const eventType = message.headers?.['event-type']?.toString() || 'unknown';

            console.log(`📨 [Kafka] Received message from ${topic}:`, {
              partition,
              offset: message.offset,
              eventType,
              key: message.key?.toString()
            });

            // Call the registered handler for this topic
            if (this.messageHandlers[topic]) {
              await this.messageHandlers[topic](data, message);
            } else {
              console.warn(`⚠️ [Kafka] No handler registered for topic: ${topic}`);
            }
          } catch (error) {
            console.error(`❌ [Kafka] Error processing message from ${topic}:`, error);
          }
        }
      });

      console.log('🎧 [Kafka] Consumer is now listening for messages...');
    } catch (error) {
      console.error('❌ [Kafka] Failed to start consuming:', error);
      throw error;
    }
  }
}

module.exports = { KafkaConsumer };
