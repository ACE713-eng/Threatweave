"""
Streaming Modules - Kafka
"""

from typing import Optional
import json

class KafkaProducer:
    """Kafka Producer wrapper"""
    
    def __init__(self, bootstrap_servers: str):
        """Initialize Kafka producer"""
        try:
            from kafka import KafkaProducer as BaseProducer
            self.producer = BaseProducer(
                bootstrap_servers=bootstrap_servers.split(','),
                value_serializer=lambda v: json.dumps(v).encode('utf-8')
            )
        except:
            self.producer = None
    
    def send_log(self, topic: str, message: dict) -> bool:
        """Send log to Kafka topic"""
        if not self.producer:
            return False
        try:
            self.producer.send(topic, value=message)
            self.producer.flush()
            return True
        except:
            return False
    
    def close(self):
        """Close producer"""
        if self.producer:
            self.producer.close()

class KafkaConsumer:
    """Kafka Consumer wrapper"""
    
    def __init__(self, bootstrap_servers: str, group_id: str, topic: str):
        """Initialize Kafka consumer"""
        try:
            from kafka import KafkaConsumer as BaseConsumer
            self.consumer = BaseConsumer(
                topic,
                bootstrap_servers=bootstrap_servers.split(','),
                group_id=group_id,
                value_deserializer=lambda m: json.loads(m.decode('utf-8'))
            )
        except:
            self.consumer = None
    
    def get_messages(self, timeout_ms: int = 1000):
        """Get messages from Kafka"""
        if not self.consumer:
            return []
        try:
            messages = self.consumer.poll(timeout_ms=timeout_ms)
            result = []
            for topic_partition, records in messages.items():
                for record in records:
                    result.append(record.value)
            return result
        except:
            return []
    
    def close(self):
        """Close consumer"""
        if self.consumer:
            self.consumer.close()
