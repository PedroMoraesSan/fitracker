from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta, date
import jwt
from jwt import PyJWTError

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT and Password settings
SECRET_KEY = "your-secret-key-change-this-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30 * 24 * 60  # 30 days

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    age: Optional[int] = None
    weight: Optional[float] = None
    height: Optional[float] = None
    goals: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    age: Optional[int] = None
    weight: Optional[float] = None
    height: Optional[float] = None
    goals: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    hashed_password: str

class UserProfile(BaseModel):
    id: str
    email: EmailStr
    name: str
    age: Optional[int] = None
    weight: Optional[float] = None
    height: Optional[float] = None
    goals: Optional[str] = None

class Exercise(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category: str  # strength, cardio, flexibility
    muscle_group: str
    description: str
    instructions: List[str]

class TrainingPlanExercise(BaseModel):
    exercise_id: str
    sets: int
    reps: Optional[str] = None  # e.g., "10-12" or "45 seconds"
    weight: Optional[str] = None
    rest_time: Optional[str] = None
    notes: Optional[str] = None

class TrainingPlan(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    description: str
    exercises: List[TrainingPlanExercise]
    scheduled_days: List[str]  # ["monday", "wednesday", "friday"]
    created_at: datetime = Field(default_factory=datetime.utcnow)
    created_by: str = "coach"  # For future coach functionality

class WorkoutSession(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    training_plan_id: str
    date: date
    completed_exercises: List[str]  # List of exercise IDs
    completion_percentage: float
    duration_minutes: Optional[int] = None
    notes: Optional[str] = None
    completed_at: Optional[datetime] = None

class ExerciseCompletion(BaseModel):
    exercise_id: str
    completed: bool
    actual_sets: Optional[int] = None
    actual_reps: Optional[str] = None
    actual_weight: Optional[str] = None

class WorkoutSessionUpdate(BaseModel):
    completed_exercises: List[ExerciseCompletion]
    duration_minutes: Optional[int] = None
    notes: Optional[str] = None

class Token(BaseModel):
    access_token: str
    token_type: str

# Utility functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except PyJWTError:
        raise credentials_exception
    
    user = await db.users.find_one({"id": user_id})
    if user is None:
        raise credentials_exception
    return UserProfile(**user)

# Seed data
async def create_seed_data():
    # Check if exercises already exist
    existing_exercises = await db.exercises.count_documents({})
    if existing_exercises > 0:
        return
    
    seed_exercises = [
        # Strength - Upper Body
        {"name": "Push-ups", "category": "strength", "muscle_group": "chest", "description": "Classic bodyweight chest exercise", "instructions": ["Start in plank position", "Lower chest to ground", "Push back up", "Repeat"]},
        {"name": "Pull-ups", "category": "strength", "muscle_group": "back", "description": "Upper body pulling exercise", "instructions": ["Hang from bar", "Pull body up", "Lower with control", "Repeat"]},
        {"name": "Dumbbell Bench Press", "category": "strength", "muscle_group": "chest", "description": "Chest strengthening with dumbbells", "instructions": ["Lie on bench", "Press dumbbells up", "Lower with control", "Repeat"]},
        {"name": "Dumbbell Rows", "category": "strength", "muscle_group": "back", "description": "Back strengthening exercise", "instructions": ["Bend forward", "Pull dumbbells to ribs", "Lower with control", "Repeat"]},
        {"name": "Shoulder Press", "category": "strength", "muscle_group": "shoulders", "description": "Overhead pressing movement", "instructions": ["Start at shoulder level", "Press overhead", "Lower with control", "Repeat"]},
        
        # Strength - Lower Body
        {"name": "Squats", "category": "strength", "muscle_group": "legs", "description": "Fundamental lower body exercise", "instructions": ["Stand with feet shoulder-width", "Lower as if sitting", "Keep chest up", "Stand back up"]},
        {"name": "Lunges", "category": "strength", "muscle_group": "legs", "description": "Single-leg strengthening", "instructions": ["Step forward", "Lower back knee", "Push back to start", "Alternate legs"]},
        {"name": "Deadlifts", "category": "strength", "muscle_group": "legs", "description": "Hip hinge movement", "instructions": ["Stand with feet hip-width", "Hinge at hips", "Lower weight", "Stand tall"]},
        {"name": "Calf Raises", "category": "strength", "muscle_group": "legs", "description": "Calf strengthening", "instructions": ["Rise on toes", "Hold briefly", "Lower slowly", "Repeat"]},
        
        # Cardio
        {"name": "Jumping Jacks", "category": "cardio", "muscle_group": "full_body", "description": "Full body cardio movement", "instructions": ["Jump feet apart", "Raise arms overhead", "Jump feet together", "Lower arms"]},
        {"name": "Burpees", "category": "cardio", "muscle_group": "full_body", "description": "High-intensity full body exercise", "instructions": ["Drop to squat", "Jump back to plank", "Do push-up", "Jump back to squat", "Jump up"]},
        {"name": "Mountain Climbers", "category": "cardio", "muscle_group": "full_body", "description": "Dynamic plank variation", "instructions": ["Start in plank", "Bring knee to chest", "Switch legs quickly", "Keep core tight"]},
        {"name": "High Knees", "category": "cardio", "muscle_group": "legs", "description": "Running in place variation", "instructions": ["Lift knees high", "Pump arms", "Stay light on feet", "Maintain rhythm"]},
        
        # Core
        {"name": "Plank", "category": "strength", "muscle_group": "core", "description": "Core stability exercise", "instructions": ["Hold straight line", "Engage core", "Keep hips level", "Breathe normally"]},
        {"name": "Crunches", "category": "strength", "muscle_group": "core", "description": "Abdominal strengthening", "instructions": ["Lie on back", "Lift shoulders", "Contract abs", "Lower slowly"]},
        
        # Flexibility
        {"name": "Cat-Cow Stretch", "category": "flexibility", "muscle_group": "back", "description": "Spinal mobility exercise", "instructions": ["Start on hands and knees", "Arch back (cow)", "Round back (cat)", "Move slowly"]},
        {"name": "Child's Pose", "category": "flexibility", "muscle_group": "back", "description": "Relaxing stretch", "instructions": ["Kneel on floor", "Sit back on heels", "Stretch arms forward", "Hold and breathe"]}
    ]
    
    exercises_with_ids = [Exercise(**{**ex, "id": str(uuid.uuid4())}) for ex in seed_exercises]
    await db.exercises.insert_many([ex.dict() for ex in exercises_with_ids])

# Auth routes
@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_dict = user_data.dict()
    user_dict["hashed_password"] = hash_password(user_data.password)
    del user_dict["password"]
    
    user = User(**user_dict)
    await db.users.insert_one(user.dict())
    
    # Create access token
    access_token = create_access_token(data={"sub": user.id})
    return {"access_token": access_token, "token_type": "bearer"}

@api_router.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    user = await db.users.find_one({"email": user_data.email})
    if not user or not verify_password(user_data.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token = create_access_token(data={"sub": user["id"]})
    return {"access_token": access_token, "token_type": "bearer"}

# User routes
@api_router.get("/user/profile", response_model=UserProfile)
async def get_profile(current_user: UserProfile = Depends(get_current_user)):
    return current_user

@api_router.put("/user/profile", response_model=UserProfile)
async def update_profile(profile_data: dict, current_user: UserProfile = Depends(get_current_user)):
    allowed_fields = {"name", "age", "weight", "height", "goals"}
    update_data = {k: v for k, v in profile_data.items() if k in allowed_fields}
    
    await db.users.update_one({"id": current_user.id}, {"$set": update_data})
    updated_user = await db.users.find_one({"id": current_user.id})
    return UserProfile(**updated_user)

# Exercise routes
@api_router.get("/exercises", response_model=List[Exercise])
async def get_exercises():
    exercises = await db.exercises.find().to_list(1000)
    return [Exercise(**exercise) for exercise in exercises]

@api_router.get("/exercises/{exercise_id}", response_model=Exercise)
async def get_exercise(exercise_id: str):
    exercise = await db.exercises.find_one({"id": exercise_id})
    if not exercise:
        raise HTTPException(status_code=404, detail="Exercise not found")
    return Exercise(**exercise)

# Training plan routes
@api_router.get("/training-plans", response_model=List[TrainingPlan])
async def get_training_plans(current_user: UserProfile = Depends(get_current_user)):
    plans = await db.training_plans.find({"user_id": current_user.id}).to_list(1000)
    return [TrainingPlan(**plan) for plan in plans]

@api_router.get("/training-plans/{plan_id}", response_model=TrainingPlan)
async def get_training_plan(plan_id: str, current_user: UserProfile = Depends(get_current_user)):
    plan = await db.training_plans.find_one({"id": plan_id, "user_id": current_user.id})
    if not plan:
        raise HTTPException(status_code=404, detail="Training plan not found")
    return TrainingPlan(**plan)

# Workout session routes
@api_router.post("/workout-sessions", response_model=WorkoutSession)
async def create_workout_session(training_plan_id: str, workout_date: str, current_user: UserProfile = Depends(get_current_user)):
    # Check if session already exists for this date
    session_date = datetime.strptime(workout_date, "%Y-%m-%d").date()
    existing_session = await db.workout_sessions.find_one({
        "user_id": current_user.id,
        "training_plan_id": training_plan_id,
        "date": session_date.isoformat()
    })
    
    if existing_session:
        return WorkoutSession(**existing_session)
    
    # Create new session
    session = WorkoutSession(
        user_id=current_user.id,
        training_plan_id=training_plan_id,
        date=session_date,
        completed_exercises=[],
        completion_percentage=0.0
    )
    
    await db.workout_sessions.insert_one(session.dict())
    return session

@api_router.get("/workout-sessions", response_model=List[WorkoutSession])
async def get_workout_sessions(current_user: UserProfile = Depends(get_current_user)):
    sessions = await db.workout_sessions.find({"user_id": current_user.id}).to_list(1000)
    return [WorkoutSession(**session) for session in sessions]

@api_router.put("/workout-sessions/{session_id}")
async def update_workout_session(session_id: str, update_data: WorkoutSessionUpdate, current_user: UserProfile = Depends(get_current_user)):
    session = await db.workout_sessions.find_one({"id": session_id, "user_id": current_user.id})
    if not session:
        raise HTTPException(status_code=404, detail="Workout session not found")
    
    completed_exercise_ids = [ex.exercise_id for ex in update_data.completed_exercises if ex.completed]
    total_exercises = len(update_data.completed_exercises)
    completion_percentage = (len(completed_exercise_ids) / total_exercises * 100) if total_exercises > 0 else 0
    
    update_dict = {
        "completed_exercises": completed_exercise_ids,
        "completion_percentage": completion_percentage,
        "completed_at": datetime.utcnow() if completion_percentage > 0 else None
    }
    
    if update_data.duration_minutes:
        update_dict["duration_minutes"] = update_data.duration_minutes
    if update_data.notes:
        update_dict["notes"] = update_data.notes
    
    await db.workout_sessions.update_one({"id": session_id}, {"$set": update_dict})
    
    updated_session = await db.workout_sessions.find_one({"id": session_id})
    return WorkoutSession(**updated_session)

# Analytics routes
@api_router.get("/analytics/progress")
async def get_progress_analytics(current_user: UserProfile = Depends(get_current_user)):
    # Get recent workout sessions (last 30 days)
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    sessions = await db.workout_sessions.find({
        "user_id": current_user.id,
        "completed_at": {"$gte": thirty_days_ago}
    }).to_list(1000)
    
    total_workouts = len(sessions)
    completed_workouts = len([s for s in sessions if s.get("completion_percentage", 0) >= 100])
    
    # Calculate streak
    recent_sessions = sorted(sessions, key=lambda x: x["date"], reverse=True)
    current_streak = 0
    today = date.today()
    
    for session in recent_sessions:
        session_date = datetime.fromisoformat(session["date"]).date()
        if session_date == today - timedelta(days=current_streak) and session.get("completion_percentage", 0) >= 100:
            current_streak += 1
        else:
            break
    
    return {
        "total_workouts": total_workouts,
        "completed_workouts": completed_workouts,
        "completion_rate": (completed_workouts / total_workouts * 100) if total_workouts > 0 else 0,
        "current_streak": current_streak,
        "last_30_days_sessions": len(sessions)
    }

# Startup event
@app.on_event("startup")
async def startup_event():
    await create_seed_data()

# Include router
app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()