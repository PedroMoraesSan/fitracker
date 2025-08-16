import requests
import sys
import json
from datetime import datetime, date
import time

class FitnessAppAPITester:
    def __init__(self, base_url="https://workout-streak-app.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_user_email = f"test_user_{datetime.now().strftime('%H%M%S')}@test.com"
        self.test_user_password = "TestPass123!"

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED {details}")
        else:
            print(f"❌ {name} - FAILED {details}")

    def make_request(self, method, endpoint, data=None, expected_status=200):
        """Make HTTP request with proper headers"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            
            success = response.status_code == expected_status
            return success, response
        except Exception as e:
            print(f"Request failed: {str(e)}")
            return False, None

    def test_user_registration(self):
        """Test user registration endpoint"""
        user_data = {
            "email": self.test_user_email,
            "password": self.test_user_password,
            "name": "Test User",
            "age": 25,
            "weight": 70.5,
            "height": 175.0,
            "goals": "Build muscle and lose weight"
        }
        
        success, response = self.make_request('POST', 'auth/register', user_data, 200)
        
        if success and response:
            try:
                data = response.json()
                if 'access_token' in data:
                    self.token = data['access_token']
                    self.log_test("User Registration", True, f"- Token received")
                    return True
                else:
                    self.log_test("User Registration", False, "- No token in response")
            except:
                self.log_test("User Registration", False, "- Invalid JSON response")
        else:
            error_msg = ""
            if response:
                try:
                    error_data = response.json()
                    error_msg = f"- {error_data.get('detail', 'Unknown error')}"
                except:
                    error_msg = f"- Status: {response.status_code}"
            self.log_test("User Registration", False, error_msg)
        
        return False

    def test_user_login(self):
        """Test user login endpoint"""
        login_data = {
            "email": self.test_user_email,
            "password": self.test_user_password
        }
        
        success, response = self.make_request('POST', 'auth/login', login_data, 200)
        
        if success and response:
            try:
                data = response.json()
                if 'access_token' in data:
                    self.token = data['access_token']
                    self.log_test("User Login", True, f"- Token received")
                    return True
                else:
                    self.log_test("User Login", False, "- No token in response")
            except:
                self.log_test("User Login", False, "- Invalid JSON response")
        else:
            error_msg = ""
            if response:
                try:
                    error_data = response.json()
                    error_msg = f"- {error_data.get('detail', 'Unknown error')}"
                except:
                    error_msg = f"- Status: {response.status_code}"
            self.log_test("User Login", False, error_msg)
        
        return False

    def test_get_profile(self):
        """Test get user profile endpoint"""
        success, response = self.make_request('GET', 'user/profile', expected_status=200)
        
        if success and response:
            try:
                data = response.json()
                if 'email' in data and 'name' in data:
                    self.user_id = data.get('id')
                    self.log_test("Get Profile", True, f"- User: {data['name']}")
                    return True
                else:
                    self.log_test("Get Profile", False, "- Missing required fields")
            except:
                self.log_test("Get Profile", False, "- Invalid JSON response")
        else:
            self.log_test("Get Profile", False, f"- Status: {response.status_code if response else 'No response'}")
        
        return False

    def test_update_profile(self):
        """Test update user profile endpoint"""
        update_data = {
            "name": "Updated Test User",
            "age": 26,
            "weight": 72.0,
            "goals": "Updated fitness goals"
        }
        
        success, response = self.make_request('PUT', 'user/profile', update_data, 200)
        
        if success and response:
            try:
                data = response.json()
                if data.get('name') == "Updated Test User" and data.get('age') == 26:
                    self.log_test("Update Profile", True, f"- Profile updated successfully")
                    return True
                else:
                    self.log_test("Update Profile", False, "- Profile not updated correctly")
            except:
                self.log_test("Update Profile", False, "- Invalid JSON response")
        else:
            self.log_test("Update Profile", False, f"- Status: {response.status_code if response else 'No response'}")
        
        return False

    def test_get_exercises(self):
        """Test get exercises endpoint"""
        success, response = self.make_request('GET', 'exercises', expected_status=200)
        
        if success and response:
            try:
                data = response.json()
                if isinstance(data, list) and len(data) > 0:
                    exercise_count = len(data)
                    # Check if exercises have required fields
                    first_exercise = data[0]
                    required_fields = ['id', 'name', 'category', 'muscle_group', 'description', 'instructions']
                    if all(field in first_exercise for field in required_fields):
                        self.log_test("Get Exercises", True, f"- Found {exercise_count} exercises")
                        return True, data
                    else:
                        self.log_test("Get Exercises", False, "- Missing required fields in exercises")
                else:
                    self.log_test("Get Exercises", False, "- No exercises found")
            except:
                self.log_test("Get Exercises", False, "- Invalid JSON response")
        else:
            self.log_test("Get Exercises", False, f"- Status: {response.status_code if response else 'No response'}")
        
        return False, []

    def test_get_training_plans(self):
        """Test get training plans endpoint"""
        success, response = self.make_request('GET', 'training-plans', expected_status=200)
        
        if success and response:
            try:
                data = response.json()
                if isinstance(data, list):
                    plan_count = len(data)
                    self.log_test("Get Training Plans", True, f"- Found {plan_count} training plans")
                    return True, data
                else:
                    self.log_test("Get Training Plans", False, "- Invalid response format")
            except:
                self.log_test("Get Training Plans", False, "- Invalid JSON response")
        else:
            self.log_test("Get Training Plans", False, f"- Status: {response.status_code if response else 'No response'}")
        
        return False, []

    def test_create_workout_session(self, training_plan_id=None):
        """Test create workout session endpoint"""
        # If no training plan ID provided, get the first available one
        if not training_plan_id:
            plans_success, plans = self.test_get_training_plans()
            if plans_success and len(plans) > 0:
                training_plan_id = plans[0]['id']
            else:
                self.log_test("Create Workout Session", False, "- No training plans available")
                return False, None
        
        today = date.today().isoformat()
        
        success, response = self.make_request('POST', f'workout-sessions?training_plan_id={training_plan_id}&workout_date={today}', expected_status=200)
        
        if success and response:
            try:
                data = response.json()
                if 'id' in data and 'user_id' in data:
                    session_id = data['id']
                    self.log_test("Create Workout Session", True, f"- Session created: {session_id}")
                    return True, session_id
                else:
                    self.log_test("Create Workout Session", False, "- Missing required fields")
            except:
                self.log_test("Create Workout Session", False, "- Invalid JSON response")
        else:
            self.log_test("Create Workout Session", False, f"- Status: {response.status_code if response else 'No response'}")
        
        return False, None

    def test_get_workout_sessions(self):
        """Test get workout sessions endpoint"""
        success, response = self.make_request('GET', 'workout-sessions', expected_status=200)
        
        if success and response:
            try:
                data = response.json()
                if isinstance(data, list):
                    session_count = len(data)
                    self.log_test("Get Workout Sessions", True, f"- Found {session_count} workout sessions")
                    return True, data
                else:
                    self.log_test("Get Workout Sessions", False, "- Invalid response format")
            except:
                self.log_test("Get Workout Sessions", False, "- Invalid JSON response")
        else:
            self.log_test("Get Workout Sessions", False, f"- Status: {response.status_code if response else 'No response'}")
        
        return False, []

    def test_analytics_progress(self):
        """Test analytics progress endpoint"""
        success, response = self.make_request('GET', 'analytics/progress', expected_status=200)
        
        if success and response:
            try:
                data = response.json()
                required_fields = ['total_workouts', 'completed_workouts', 'completion_rate', 'current_streak']
                if all(field in data for field in required_fields):
                    self.log_test("Analytics Progress", True, f"- Streak: {data['current_streak']}, Rate: {data['completion_rate']:.1f}%")
                    return True
                else:
                    self.log_test("Analytics Progress", False, "- Missing required analytics fields")
            except:
                self.log_test("Analytics Progress", False, "- Invalid JSON response")
        else:
            self.log_test("Analytics Progress", False, f"- Status: {response.status_code if response else 'No response'}")
        
        return False

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Fitness App API Tests...")
        print(f"📍 Testing against: {self.base_url}")
        print("=" * 60)

        # Test authentication flow
        print("\n🔐 Testing Authentication...")
        if not self.test_user_registration():
            print("❌ Registration failed, stopping tests")
            return False

        # Test profile management
        print("\n👤 Testing Profile Management...")
        self.test_get_profile()
        self.test_update_profile()

        # Test exercises
        print("\n💪 Testing Exercise Management...")
        exercises_success, exercises = self.test_get_exercises()

        # Test training plans
        print("\n📋 Testing Training Plans...")
        plans_success, plans = self.test_get_training_plans()

        # Test workout sessions
        print("\n🏃 Testing Workout Sessions...")
        if plans_success and len(plans) > 0:
            self.test_create_workout_session(plans[0]['id'])
        else:
            self.test_create_workout_session()
        self.test_get_workout_sessions()

        # Test analytics
        print("\n📊 Testing Analytics...")
        self.test_analytics_progress()

        # Print final results
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            failed_tests = self.tests_run - self.tests_passed
            print(f"⚠️  {failed_tests} test(s) failed")
            return False

def main():
    """Main test runner"""
    tester = FitnessAppAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())