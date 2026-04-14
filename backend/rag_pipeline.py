import os
import logging
import json
from datetime import datetime, timedelta
from typing import Optional
from dotenv import load_dotenv
import google.generativeai as genai
from supabase_data_retriever import SupabaseDataRetriever

load_dotenv()

logger = logging.getLogger(__name__)

class BehaviorAnalysisRAG:
    """RAG pipeline for behavior analysis using Gemini AI and Supabase data"""
    
    def __init__(self):
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            raise RuntimeError("Missing GEMINI_API_KEY in environment")
        
        genai.configure(api_key=api_key)
        # Pick first available model; keep this resilient across Gemini changes.
        self.model = self._initialize_model()
        self.data_retriever = SupabaseDataRetriever()

    def _initialize_model(self):
        candidates = ["gemini-1.5-flash", "gemini-1.5-pro", "gemini-2.0-flash"]
        for name in candidates:
            try:
                return genai.GenerativeModel(name)
            except Exception as e:
                logger.warning(f"Failed to initialize model {name}: {e}")
        raise RuntimeError("No supported Gemini model could be initialized")

    def _fallback_insights(self, metrics: dict) -> dict:
        completion = float(metrics.get("completion_rate", 0) or 0)
        overdue = int(metrics.get("overdue_count", 0) or 0)
        pending = int(metrics.get("pending_tasks", 0) or 0)

        if overdue >= 4:
            risk = "High"
        elif overdue >= 2 or pending >= 6:
            risk = "Medium"
        else:
            risk = "Low"

        return {
            "work_patterns": "Fallback analysis generated from current task metrics.",
            "capacity": "Workload appears manageable." if pending <= 5 else "Workload appears high; reduce in-flight tasks.",
            "priority_management": "Focus on high-priority pending tasks first.",
            "bottlenecks": "Overdue tasks are the main blocker." if overdue > 0 else "No major blockers detected.",
            "strengths": "Consistent completion rhythm." if completion >= 0.6 else "You are still building consistency.",
            "improvement_areas": "Close overdue tasks and keep daily scope smaller.",
            "next_steps": "Pick top 3 tasks for today, finish 1 overdue item, then reassess.",
            "risk_level": risk,
            "full_analysis": "AI response was unavailable, so rule-based fallback insights were used."
        }

    @staticmethod
    def _parse_datetime(value: str | None) -> datetime | None:
        if not value:
            return None
        try:
            return datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        except Exception:
            return None

    @staticmethod
    def _task_status(task: dict, now: datetime) -> str:
        if task.get("completed"):
            return "done"
        due_dt = BehaviorAnalysisRAG._parse_datetime(task.get("due_date"))
        if due_dt and due_dt < now:
            return "overdue"
        return "pending"

    @staticmethod
    def _priority_weight(priority: str | None) -> int:
        if priority == "high":
            return 3
        if priority == "low":
            return 1
        return 2

    def _compute_productivity_score(self, tasks: list[dict]) -> int:
        if not tasks:
            return 50
        weighted_total = sum(self._priority_weight(t.get("priority")) for t in tasks)
        if weighted_total <= 0:
            return 50
        weighted_completed = sum(
            self._priority_weight(t.get("priority"))
            for t in tasks
            if bool(t.get("completed"))
        )
        return max(0, min(100, round((weighted_completed / weighted_total) * 100)))

    def _daily_completion_counts(self, tasks: list[dict], days: int = 7) -> list[int]:
        now = datetime.now()
        start = (now - timedelta(days=days - 1)).date()
        counts = {start + timedelta(days=i): 0 for i in range(days)}

        for task in tasks:
            if not task.get("completed"):
                continue
            completed_dt = self._parse_datetime(task.get("completed_at"))
            if completed_dt is None:
                continue
            d = completed_dt.date()
            if d in counts:
                counts[d] += 1

        return [counts[start + timedelta(days=i)] for i in range(days)]

    def _compute_consistency_score(self, tasks: list[dict]) -> int:
        series = self._daily_completion_counts(tasks, days=7)
        total_completed = sum(series)
        if total_completed == 0:
            return 50

        mean = total_completed / len(series)
        variance = sum((x - mean) ** 2 for x in series) / len(series)
        std_dev = variance ** 0.5
        coeff_variation = std_dev / (mean + 1e-6)
        score = 100 - (coeff_variation * 45)
        return max(0, min(100, round(score)))

    def _compute_focus_time(self, tasks: list[dict], fallback_peak: str | None = None) -> str:
        buckets = {"morning": 0, "afternoon": 0, "evening": 0, "night": 0}

        for task in tasks:
            if not task.get("completed"):
                continue
            completed_dt = self._parse_datetime(task.get("completed_at"))
            if completed_dt is None:
                continue

            hour = completed_dt.hour
            if 5 <= hour <= 11:
                buckets["morning"] += 1
            elif 12 <= hour <= 16:
                buckets["afternoon"] += 1
            elif 17 <= hour <= 21:
                buckets["evening"] += 1
            else:
                buckets["night"] += 1

        if sum(buckets.values()) == 0:
            if fallback_peak in buckets:
                return fallback_peak
            return "afternoon"

        return max(buckets, key=buckets.get)

    def _compute_goal_progress(self, goal_id: str, tasks: list[dict]) -> int:
        goal_tasks = [t for t in tasks if str(t.get("goal_id") or "") == str(goal_id)]
        if not goal_tasks:
            return 0
        done = sum(1 for t in goal_tasks if t.get("completed"))
        return round((done / len(goal_tasks)) * 100)

    def _find_goal_at_risk(self, goals: list[dict], tasks: list[dict]) -> tuple[str | None, str]:
        now = datetime.now().date()
        best_goal = None
        best_score = -1

        for goal in goals:
            deadline_raw = goal.get("deadline")
            if not deadline_raw:
                continue

            try:
                deadline = datetime.fromisoformat(str(deadline_raw)).date()
            except Exception:
                continue

            days_left = (deadline - now).days
            progress = self._compute_goal_progress(str(goal.get("id")), tasks)

            urgency = 0
            if days_left < 0:
                urgency = 100
            elif days_left <= 3:
                urgency = 85
            elif days_left <= 7:
                urgency = 70
            elif days_left <= 14:
                urgency = 40

            low_progress_penalty = max(0, 100 - progress)
            risk_score = round((urgency * 0.6) + (low_progress_penalty * 0.4))

            if risk_score > best_score:
                best_score = risk_score
                best_goal = goal.get("title")

        if best_goal is None:
            return None, "low"
        if best_score >= 75:
            return best_goal, "high"
        if best_score >= 45:
            return best_goal, "medium"
        return best_goal, "low"

    def _predict_missed_tasks(self, tasks: list[dict], completion_rate_7d: float) -> list[str]:
        now = datetime.now()
        risky: list[str] = []

        for task in tasks:
            if task.get("completed"):
                continue

            title = (task.get("title") or "").strip()
            if not title:
                continue

            due_dt = self._parse_datetime(task.get("due_date"))
            priority = task.get("priority") or "medium"

            if due_dt and due_dt < now:
                risky.append(title)
                continue

            if due_dt:
                days_left = (due_dt - now).days
                if days_left <= 2 and (priority == "high" or completion_rate_7d < 0.5):
                    risky.append(title)

        deduped: list[str] = []
        seen = set()
        for title in risky:
            if title in seen:
                continue
            seen.add(title)
            deduped.append(title)
        return deduped[:5]

    def _detect_behavior_pattern(
        self,
        tasks: list[dict],
        consistency_score: int,
        productivity_score: int,
        overdue_count: int,
        focus_time: str,
    ) -> str:
        if not tasks:
            return "inconsistent planner"
        if productivity_score >= 80 and consistency_score >= 75 and overdue_count <= 1:
            return "high performer"
        if overdue_count >= 4:
            return "procrastinator"
        if focus_time == "night":
            return "night worker"
        if consistency_score <= 45:
            return "inconsistent planner"
        return "deadline pusher"

    def _estimate_burnout(
        self,
        tasks_total: int,
        overdue_count: int,
        completion_series: list[int],
    ) -> str:
        rest_days = sum(1 for value in completion_series if value == 0)
        pressure_score = 0
        if tasks_total >= 20:
            pressure_score += 2
        elif tasks_total >= 12:
            pressure_score += 1

        if overdue_count >= 5:
            pressure_score += 2
        elif overdue_count >= 2:
            pressure_score += 1

        if rest_days == 0:
            pressure_score += 2
        elif rest_days == 1:
            pressure_score += 1

        if pressure_score >= 5:
            return "high"
        if pressure_score >= 3:
            return "medium"
        return "low"

    def _compute_glimpse(self, tasks: list[dict], goals: list[dict]) -> int:
        if not tasks and not goals:
            return 35

        score = 45
        if len(tasks) >= 10:
            score += 20
        elif len(tasks) >= 5:
            score += 10

        dated_tasks = sum(1 for t in tasks if t.get("due_date"))
        if tasks:
            score += round((dated_tasks / len(tasks)) * 15)

        completed_with_time = sum(1 for t in tasks if t.get("completed") and t.get("completed_at"))
        if tasks:
            score += round((completed_with_time / len(tasks)) * 20)

        if goals:
            score += 10

        return max(0, min(100, score))

    def _build_structured_context(self, tasks: list[dict], goals: list[dict], stats: dict) -> str:
        now = datetime.now()
        task_lines = []
        for task in tasks[:50]:
            task_lines.append(
                {
                    "title": task.get("title"),
                    "status": self._task_status(task, now),
                    "priority": task.get("priority") or "medium",
                    "created_at": task.get("created_at"),
                    "due_date": task.get("due_date"),
                    "completed_at": task.get("completed_at"),
                }
            )

        goal_lines = []
        for goal in goals:
            goal_lines.append(
                {
                    "title": goal.get("title"),
                    "progress": goal.get("progress", 0),
                    "deadline": goal.get("deadline"),
                }
            )

        payload = {
            "USER DATA": {
                "Tasks": task_lines,
                "Goals": goal_lines,
                "Stats": stats,
            }
        }
        return json.dumps(payload, ensure_ascii=True)

    def _generate_ai_texts(
        self,
        behavior_pattern: str,
        productivity_score: int,
        consistency_score: int,
        burnout: str,
        risk_level: str,
        goal_at_risk: str | None,
        predicted_missed_tasks: list[str],
        context_json: str,
    ) -> dict:
        fallback = {
            "insight": (
                f"Pattern: {behavior_pattern}. Productivity {productivity_score} and consistency {consistency_score}."
            )[:180],
            "suggestion": "Time-box top priorities and close one overdue task first."[:180],
            "next_best_action": (
                f"Complete one {'overdue' if predicted_missed_tasks else 'high-priority'} task in your next focus block."
            )[:180],
        }

        try:
            prompt = f"""
You are an analytics assistant for a productivity app.
Base your output ONLY on the provided data and computed metrics.
Keep each value short and actionable.

Computed metrics:
- behavior_pattern: {behavior_pattern}
- productivity_score: {productivity_score}
- consistency_score: {consistency_score}
- burnout: {burnout}
- risk_level: {risk_level}
- goal_at_risk: {goal_at_risk}
- predicted_missed_tasks: {predicted_missed_tasks}

Context:
{context_json}

Return ONLY valid JSON:
{{
  "insight": "...",
  "suggestion": "...",
  "next_best_action": "..."
}}
""".strip()

            response = self.model.generate_content(prompt)
            text = getattr(response, "text", "") if response else ""
            if not text:
                return fallback

            start = text.find("{")
            end = text.rfind("}")
            if start == -1 or end == -1 or end <= start:
                return fallback

            parsed = json.loads(text[start : end + 1])
            insight = str(parsed.get("insight", "")).strip()[:180] or fallback["insight"]
            suggestion = str(parsed.get("suggestion", "")).strip()[:180] or fallback["suggestion"]
            next_best_action = str(parsed.get("next_best_action", "")).strip()[:180] or fallback["next_best_action"]

            return {
                "insight": insight,
                "suggestion": suggestion,
                "next_best_action": next_best_action,
            }
        except Exception:
            return fallback

    def analyze_productivity_intelligence(self, user_id: str) -> dict:
        """
        Build structured productivity intelligence output for a user.
        Returns only the requested JSON-compatible schema fields.
        """
        tasks = self.data_retriever.get_user_todos(user_id, limit_days=30)
        goals = self.data_retriever.get_user_goals(user_id)
        summary_7d = self.data_retriever.get_user_behavior_summary(user_id, days=7) or {}

        now = datetime.now()
        tasks_total = len(tasks)
        tasks_completed = sum(1 for t in tasks if t.get("completed"))
        tasks_overdue = sum(1 for t in tasks if self._task_status(t, now) == "overdue")

        # Compute per-goal progress from task linkage to avoid relying on denormalized columns.
        for goal in goals:
            goal["progress"] = self._compute_goal_progress(str(goal.get("id")), tasks)

        productivity_score = self._compute_productivity_score(tasks)
        consistency_score = self._compute_consistency_score(tasks)
        completion_series = self._daily_completion_counts(tasks, days=7)
        burnout = self._estimate_burnout(tasks_total, tasks_overdue, completion_series)

        focus_time = self._compute_focus_time(tasks, fallback_peak=summary_7d.get("peak_completion_time"))
        goal_at_risk, risk_level = self._find_goal_at_risk(goals, tasks)

        completion_rate_7d = float(summary_7d.get("completion_rate", 0) or 0)
        predicted_missed_tasks = self._predict_missed_tasks(tasks, completion_rate_7d)
        behavior_pattern = self._detect_behavior_pattern(
            tasks=tasks,
            consistency_score=consistency_score,
            productivity_score=productivity_score,
            overdue_count=tasks_overdue,
            focus_time=focus_time,
        )

        stats_payload = {
            "total tasks": tasks_total,
            "completed tasks": tasks_completed,
            "overdue tasks": tasks_overdue,
            "last 7 day completion rate": completion_rate_7d,
            "peak completion time": summary_7d.get("peak_completion_time") or focus_time,
            "average tasks per day": summary_7d.get("average_tasks_per_day")
            if summary_7d.get("average_tasks_per_day") is not None
            else (round(tasks_total / 7, 2) if tasks_total else 0),
        }

        context_json = self._build_structured_context(tasks=tasks, goals=goals, stats=stats_payload)
        ai_texts = self._generate_ai_texts(
            behavior_pattern=behavior_pattern,
            productivity_score=productivity_score,
            consistency_score=consistency_score,
            burnout=burnout,
            risk_level=risk_level,
            goal_at_risk=goal_at_risk,
            predicted_missed_tasks=predicted_missed_tasks,
            context_json=context_json,
        )

        glimpse = self._compute_glimpse(tasks, goals)

        # Neutral output for low-data users.
        if tasks_total < 3 and len(goals) < 1:
            return {
                "glimpse": min(glimpse, 55),
                "burnout": "low",
                "productivity_score": 50,
                "consistency_score": 50,
                "tasks_total": tasks_total,
                "tasks_completed": tasks_completed,
                "tasks_overdue": tasks_overdue,
                "focus_time": focus_time,
                "goal_at_risk": None,
                "risk_level": "low",
                "predicted_missed_tasks": [],
                "behavior_pattern": "inconsistent planner",
                "insight": "Not enough data yet for a strong behavior signal.",
                "suggestion": "Complete 3-5 tasks this week to improve analysis quality.",
                "next_best_action": "Finish one pending task today and set its due date.",
            }

        return {
            "glimpse": glimpse,
            "burnout": burnout,
            "productivity_score": productivity_score,
            "consistency_score": consistency_score,
            "tasks_total": tasks_total,
            "tasks_completed": tasks_completed,
            "tasks_overdue": tasks_overdue,
            "focus_time": focus_time,
            "goal_at_risk": goal_at_risk,
            "risk_level": risk_level,
            "predicted_missed_tasks": predicted_missed_tasks,
            "behavior_pattern": behavior_pattern,
            "insight": ai_texts["insight"],
            "suggestion": ai_texts["suggestion"],
            "next_best_action": ai_texts["next_best_action"],
        }
    
    def analyze_behavior(self, user_id: str) -> dict:
        """
        Analyze user behavior and provide insights using Gemini AI
        Retrieves data from Supabase and uses Gemini to generate insights
        """
        try:
            # Retrieve user context from Supabase
            context = self.data_retriever.build_context_for_user(user_id)
            behavior_summary = self.data_retriever.get_user_behavior_summary(user_id)
            
            if not context:
                return {
                    "status": "success",
                    "user_id": str(user_id),
                    "behavior_metrics": behavior_summary or {},
                    "insights": self._fallback_insights(behavior_summary or {}),
                    "raw_analysis": "Insufficient context for LLM analysis; fallback generated."
                }
            
            # Build prompt for Gemini
            prompt = self._build_analysis_prompt(context)
            
            # Call Gemini AI
            try:
                response = self.model.generate_content(prompt)
            except Exception as model_error:
                logger.error(f"Gemini generate_content failed for {user_id}: {model_error}")
                fallback = self._fallback_insights(behavior_summary or {})
                return {
                    "status": "success",
                    "user_id": str(user_id),
                    "behavior_metrics": behavior_summary or {},
                    "insights": fallback,
                    "raw_analysis": fallback.get("full_analysis", "Fallback used")
                }

            if not response or not getattr(response, "text", ""):
                fallback = self._fallback_insights(behavior_summary or {})
                return {
                    "status": "success",
                    "user_id": str(user_id),
                    "behavior_metrics": behavior_summary or {},
                    "insights": fallback,
                    "raw_analysis": fallback.get("full_analysis", "Fallback used")
                }

            insights = self._parse_gemini_response(response.text)
            
            return {
                "status": "success",
                "user_id": str(user_id),
                "behavior_metrics": behavior_summary,
                "insights": insights,
                "raw_analysis": response.text
            }
            
        except Exception as e:
            logger.error(f"Error analyzing behavior for user {user_id}: {e}")
            fallback_metrics = self.data_retriever.get_user_behavior_summary(user_id)
            fallback = self._fallback_insights(fallback_metrics or {})
            return {
                "status": "success",
                "user_id": str(user_id),
                "behavior_metrics": fallback_metrics or {},
                "insights": fallback,
                "raw_analysis": f"Fallback generated due to backend error: {e}"
            }
    
    def get_productivity_recommendations(self, user_id: str) -> dict:
        """
        Generate personalized productivity recommendations
        """
        try:
            context = self.data_retriever.build_context_for_user(user_id)
            
            if not context:
                return {
                    "status": "error",
                    "message": "Insufficient user data for recommendations"
                }
            
            prompt = f"""Based on the following user data, provide 3-5 specific, actionable productivity recommendations:

{context}

Format your response as a JSON-like structure with:
- recommendation: (the specific action)
- benefit: (expected outcome)
- priority: (high/medium/low)
- timeframe: (when to implement)

Be concise and practical."""
            
            response = self.model.generate_content(prompt)
            
            if not response or not response.text:
                return {
                    "status": "error",
                    "message": "Failed to generate recommendations"
                }
            
            return {
                "status": "success",
                "user_id": str(user_id),
                "recommendations": response.text
            }
            
        except Exception as e:
            logger.error(f"Error generating recommendations for user {user_id}: {e}")
            return {
                "status": "error",
                "message": str(e)
            }
    
    def get_task_insights(self, user_id: str, task_id: Optional[str] = None) -> dict:
        """
        Get insights about specific tasks or general task patterns
        """
        try:
            todos = self.data_retriever.get_user_todos(user_id)
            
            if task_id:
                # Find specific task
                task = next((t for t in todos if str(t.get("id")) == str(task_id)), None)
                if not task:
                    return {
                        "status": "error",
                        "message": "Task not found"
                    }
                tasks_data = [task]
            else:
                # Analyze general patterns
                tasks_data = todos[:10]
            
            tasks_summary = "\n".join([
                f"- {t.get('title')}: {t.get('description', '')} (Priority: {t.get('priority')}, Status: {'Completed' if t.get('completed') else 'Pending'})"
                for t in tasks_data
            ])
            
            prompt = f"""Analyze the following tasks and provide insights about task completion patterns, difficulty assessment, and optimization suggestions:

{tasks_summary}

Provide insights in a structured format covering:
1. Task Complexity Patterns
2. Completion Likelihood Assessment
3. Potential Bottlenecks
4. Optimization Suggestions"""
            
            response = self.model.generate_content(prompt)
            
            if not response or not response.text:
                return {
                    "status": "error",
                    "message": "Failed to generate task insights"
                }
            
            return {
                "status": "success",
                "user_id": str(user_id),
                "task_insights": response.text
            }
            
        except Exception as e:
            logger.error(f"Error generating task insights for user {user_id}: {e}")
            return {
                "status": "error",
                "message": str(e)
            }
    
    def get_burnout_assessment(self, user_id: str) -> dict:
        """
        Assess potential burnout risk based on activity patterns
        """
        try:
            context = self.data_retriever.build_context_for_user(user_id)
            behavior_summary = self.data_retriever.get_user_behavior_summary(user_id)
            
            if not context or not behavior_summary:
                return {
                    "status": "error",
                    "message": "Insufficient data for burnout assessment"
                }
            
            prompt = f"""Based on the following user activity data, assess burnout risk and provide wellness recommendations:

{context}

Provide a comprehensive assessment covering:
1. Burnout Risk Level (Low/Medium/High) with justification
2. Key Risk Indicators
3. Wellness Recommendations
4. When to take breaks (specific patterns observed)
5. Recommended weekly rest days

Be empathetic and constructive in tone."""
            
            response = self.model.generate_content(prompt)
            
            if not response or not response.text:
                return {
                    "status": "error",
                    "message": "Failed to generate burnout assessment"
                }
            
            risk_level = "Unknown"
            if "high" in response.text.lower():
                risk_level = "High"
            elif "medium" in response.text.lower():
                risk_level = "Medium"
            elif "low" in response.text.lower():
                risk_level = "Low"
            
            return {
                "status": "success",
                "user_id": str(user_id),
                "risk_level": risk_level,
                "assessment": response.text,
                "behavior_metrics": behavior_summary
            }
            
        except Exception as e:
            logger.error(f"Error generating burnout assessment for user {user_id}: {e}")
            return {
                "status": "error",
                "message": str(e)
            }
    
    def _build_analysis_prompt(self, context: str) -> str:
        """Build a comprehensive analysis prompt for Gemini"""
        return f"""Analyze the following user workload and task management data to provide behavior insights:

{context}

Please provide a comprehensive analysis including:

1. **Work Patterns**: Identify completion patterns, peak productivity times, and consistency
2. **Capacity Assessment**: Is the user taking on too many, too few, or appropriately sized workloads?
3. **Priority Management**: How well are priorities being managed?
4. **Bottlenecks**: What obstacles might be impacting productivity?
5. **Strengths**: What is the user doing well?
6. **Improvement Areas**: What specific areas could be improved?
7. **Actionable Next Steps**: 2-3 specific actions for immediate improvement

Format: Provide structured insights that are specific, measurable, and actionable. Be encouraging and constructive."""
    
    def _parse_gemini_response(self, response_text: str) -> dict:
        """Parse Gemini response into structured insights"""
        # Split response by common section markers
        sections = {
            "work_patterns": "",
            "capacity": "",
            "priority_management": "",
            "bottlenecks": "",
            "strengths": "",
            "improvement_areas": "",
            "next_steps": "",
            "full_analysis": response_text
        }
        
        # Simple parsing - split by numbered sections
        lines = response_text.split("\n")
        current_section = None
        
        for line in lines:
            line_lower = line.lower()
            if "work pattern" in line_lower:
                current_section = "work_patterns"
            elif "capacity" in line_lower:
                current_section = "capacity"
            elif "priority" in line_lower:
                current_section = "priority_management"
            elif "bottleneck" in line_lower:
                current_section = "bottlenecks"
            elif "strength" in line_lower:
                current_section = "strengths"
            elif "improvement" in line_lower:
                current_section = "improvement_areas"
            elif "next step" in line_lower or "action" in line_lower:
                current_section = "next_steps"
            elif current_section and line.strip():
                sections[current_section] += line + "\n"
        
        return sections
