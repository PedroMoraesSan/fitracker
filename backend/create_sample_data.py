#!/usr/bin/env python3
"""
Script to create sample training plans for demo purposes.
Run this after users are registered to assign them training plans.
"""

import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime
import uuid
import os
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

async def create_sample_training_plans():
    """Create sample training plans for existing users"""
    
    # Get all users
    users = await db.users.find().to_list(1000)
    if not users:
        print("No users found. Please register a user first.")
        return
    
    # Get all exercises
    exercises = await db.exercises.find().to_list(1000)
    if not exercises:
        print("No exercises found. Please ensure exercises are seeded.")
        return
    
    # Create exercise lookup by name for easier reference
    exercise_lookup = {ex['name']: ex['id'] for ex in exercises}
    
    # Sample training plans
    sample_plans = [
        {
            "name": "Beginner Full Body Workout",
            "description": "A comprehensive full-body workout perfect for beginners. Focuses on fundamental movements and building strength progressively.",
            "scheduled_days": ["monday", "wednesday", "friday"],
            "exercises": [
                {"name": "Push-ups", "sets": 3, "reps": "8-12", "rest_time": "60 seconds", "notes": "Start on knees if regular push-ups are too difficult"},
                {"name": "Squats", "sets": 3, "reps": "12-15", "rest_time": "60 seconds", "notes": "Focus on keeping your chest up and knees behind toes"},
                {"name": "Plank", "sets": 3, "reps": "30-60 seconds", "rest_time": "45 seconds", "notes": "Keep body straight from head to heels"},
                {"name": "Lunges", "sets": 2, "reps": "10 each leg", "rest_time": "45 seconds", "notes": "Alternate legs, keep front knee over ankle"},
                {"name": "Crunches", "sets": 2, "reps": "15-20", "rest_time": "30 seconds", "notes": "Slow and controlled movement"},
            ]
        },
        {
            "name": "Strength Building Program",
            "description": "Intermediate strength training program focusing on compound movements and progressive overload.",
            "scheduled_days": ["tuesday", "thursday", "saturday"],
            "exercises": [
                {"name": "Dumbbell Bench Press", "sets": 4, "reps": "8-10", "weight": "Choose challenging weight", "rest_time": "90 seconds", "notes": "Control the weight on both up and down phases"},
                {"name": "Dumbbell Rows", "sets": 4, "reps": "8-10", "weight": "Moderate weight", "rest_time": "90 seconds", "notes": "Pull to lower ribs, squeeze shoulder blades"},
                {"name": "Deadlifts", "sets": 3, "reps": "6-8", "weight": "Progressive weight", "rest_time": "2 minutes", "notes": "Keep back straight, drive through heels"},
                {"name": "Shoulder Press", "sets": 3, "reps": "10-12", "weight": "Moderate weight", "rest_time": "60 seconds", "notes": "Press straight up, avoid arching back"},
                {"name": "Pull-ups", "sets": 3, "reps": "As many as possible", "rest_time": "90 seconds", "notes": "Use assistance if needed, focus on form"},
            ]
        },
        {
            "name": "Cardio & Conditioning",
            "description": "High-intensity cardio workout to improve cardiovascular fitness and burn calories.",
            "scheduled_days": ["monday", "wednesday", "friday", "sunday"],
            "exercises": [
                {"name": "Jumping Jacks", "sets": 4, "reps": "45 seconds", "rest_time": "15 seconds", "notes": "Keep pace consistent throughout"},
                {"name": "Burpees", "sets": 3, "reps": "30 seconds", "rest_time": "30 seconds", "notes": "Modify by stepping instead of jumping if needed"},
                {"name": "Mountain Climbers", "sets": 4, "reps": "40 seconds", "rest_time": "20 seconds", "notes": "Keep core tight, maintain plank position"},
                {"name": "High Knees", "sets": 3, "reps": "30 seconds", "rest_time": "30 seconds", "notes": "Drive knees up high, pump arms"},
                {"name": "Plank", "sets": 2, "reps": "60 seconds", "rest_time": "60 seconds", "notes": "Cool down hold, focus on breathing"},
            ]
        }
    ]
    
    # Assign plans to users (cycle through plans)
    for i, user in enumerate(users):
        plan_template = sample_plans[i % len(sample_plans)]
        
        # Convert exercise names to IDs
        training_exercises = []
        for ex_template in plan_template["exercises"]:
            if ex_template["name"] in exercise_lookup:
                training_exercise = {
                    "exercise_id": exercise_lookup[ex_template["name"]],
                    "sets": ex_template["sets"],
                    "reps": ex_template.get("reps"),
                    "weight": ex_template.get("weight"),
                    "rest_time": ex_template.get("rest_time"),
                    "notes": ex_template.get("notes")
                }
                training_exercises.append(training_exercise)
        
        # Create training plan
        training_plan = {
            "id": str(uuid.uuid4()),
            "user_id": user["id"],
            "name": plan_template["name"],
            "description": plan_template["description"],
            "exercises": training_exercises,
            "scheduled_days": plan_template["scheduled_days"],
            "created_at": datetime.utcnow(),
            "created_by": "coach"
        }
        
        # Check if plan already exists for this user
        existing_plan = await db.training_plans.find_one({
            "user_id": user["id"],
            "name": plan_template["name"]
        })
        
        if not existing_plan:
            await db.training_plans.insert_one(training_plan)
            print(f"Created '{plan_template['name']}' for user {user['name']} ({user['email']})")
        else:
            print(f"Plan '{plan_template['name']}' already exists for user {user['name']}")

async def main():
    print("Creating sample training plans...")
    await create_sample_training_plans()
    print("Sample data creation completed!")
    client.close()

if __name__ == "__main__":
    asyncio.run(main())