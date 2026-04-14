import os
import logging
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
