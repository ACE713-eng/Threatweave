"""
Graph Service - Neo4j Integration
"""

from typing import Optional, List, Dict

class GraphService:
    """Neo4j Graph Operations"""
    
    def __init__(self, uri: str, username: str, password: str):
        """Initialize Neo4j connection"""
        try:
            from neo4j import GraphDatabase
            self.driver = GraphDatabase.driver(uri, auth=(username, password))
        except:
            self.driver = None
    
    def create_event_node(self, event_id: int, event_type: str, details: dict) -> bool:
        """Create an event node in the graph"""
        if not self.driver:
            return False
        
        with self.driver.session() as session:
            query = """
            CREATE (e:Event {id: $id, type: $type, timestamp: datetime(), details: $details})
            RETURN e
            """
            try:
                session.run(query, id=event_id, type=event_type, details=details)
                return True
            except:
                return False
    
    def create_user_node(self, user_id: int, username: str) -> bool:
        """Create a user node in the graph"""
        if not self.driver:
            return False
        
        with self.driver.session() as session:
            query = """
            MERGE (u:User {id: $id, username: $username})
            RETURN u
            """
            try:
                session.run(query, id=user_id, username=username)
                return True
            except:
                return False
    
    def create_relationship(self, user_id: int, event_id: int, relationship_type: str) -> bool:
        """Create relationship between user and event"""
        if not self.driver:
            return False
        
        with self.driver.session() as session:
            query = f"""
            MATCH (u:User {{id: $user_id}})
            MATCH (e:Event {{id: $event_id}})
            CREATE (u)-[r:{relationship_type}]->(e)
            RETURN r
            """
            try:
                session.run(query, user_id=user_id, event_id=event_id)
                return True
            except:
                return False
    
    def get_user_activity_path(self, user_id: int) -> List[Dict]:
        """Get attack path for a user"""
        if not self.driver:
            return []
        
        with self.driver.session() as session:
            query = """
            MATCH (u:User {id: $user_id})-[r]->(e:Event)
            RETURN u.username as user, r.type as relationship, e.type as event_type, e.timestamp as timestamp
            ORDER BY e.timestamp DESC
            LIMIT 50
            """
            try:
                result = session.run(query, user_id=user_id)
                return [dict(record) for record in result]
            except:
                return []
    
    def close(self):
        """Close Neo4j connection"""
        if self.driver:
            self.driver.close()
