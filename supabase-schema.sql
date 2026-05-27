-- Forge Fitness Tracker Schema

-- 1. Profiles Table (Physical stats and BMI)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  username TEXT,
  height_cm FLOAT,
  weight_kg FLOAT,
  birth_date DATE,
  gender TEXT,
  activity_level TEXT, -- sedentary, light, moderate, active, very_active
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Goals Table
CREATE TABLE IF NOT EXISTS goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL, -- 'weight', 'calories', 'protein', 'carbs', 'fat'
  target_value FLOAT NOT NULL,
  deadline DATE,
  is_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Workouts Table
CREATE TABLE IF NOT EXISTS workouts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  duration_minutes INTEGER,
  calories_burned INTEGER,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Exercises Table
CREATE TABLE IF NOT EXISTS exercises (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  workout_id UUID REFERENCES workouts ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  category TEXT, -- 'strength', 'cardio', etc.
  order_index INTEGER DEFAULT 0
);

-- 5. Sets Table (RPE, RIR, Weight)
CREATE TABLE IF NOT EXISTS exercise_sets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  exercise_id UUID REFERENCES exercises ON DELETE CASCADE NOT NULL,
  reps INTEGER NOT NULL,
  weight_kg FLOAT NOT NULL,
  rpe FLOAT, -- Rate of Perceived Exertion (1-10)
  rir INTEGER, -- Reps In Reserve
  is_warmup BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Meals Table (Macros)
CREATE TABLE IF NOT EXISTS meals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  calories FLOAT DEFAULT 0,
  protein_g FLOAT DEFAULT 0,
  carbs_g FLOAT DEFAULT 0,
  fat_g FLOAT DEFAULT 0,
  meal_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. Weight History (For tracking BMI progress)
CREATE TABLE IF NOT EXISTS weight_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  weight_kg FLOAT NOT NULL,
  logged_at DATE DEFAULT CURRENT_DATE
);

-- RLS (Row Level Security) - Basic setup
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercise_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE weight_log ENABLE ROW LEVEL SECURITY;

-- Policies (Owner only access)
CREATE POLICY "Users can only access their own profile" ON profiles FOR ALL USING (auth.uid() = id);
CREATE POLICY "Users can only access their own goals" ON goals FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can only access their own workouts" ON workouts FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can only access their own meals" ON meals FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can only access their own weight logs" ON weight_log FOR ALL USING (auth.uid() = user_id);
