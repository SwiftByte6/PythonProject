from fastapi import APIRouter, HTTPException
from uuid import UUID
from rag_pipeline import BehaviorAnalysisRAG
import logging

router = APIRouter(prefix="/ai", tags=["AI Behavior Analysis"])
logger = logging.getLogger(__name__)
rag_system = BehaviorAnalysisRAG()

@router.get("/analyze-behavior/{user_id}")
async def analyze_user_behavior(user_id: UUID):
    """
    Analyze user behavior using RAG + Gemini AI
    Returns comprehensive behavior insights based on current Supabase data
    """
    try:
        result = rag_system.analyze_behavior(str(user_id))
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Behavior analysis error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/productivity-recommendations/{user_id}")
async def get_productivity_recommendations(user_id: UUID):
    """
    Get personalized productivity recommendations based on user data
    """
    try:
        result = rag_system.get_productivity_recommendations(str(user_id))
        if result.get("status") == "error":
            raise HTTPException(status_code=400, detail=result.get("message"))
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Recommendation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/task-insights/{user_id}")
async def get_task_insights(user_id: UUID, task_id: str = None):
    """
    Get insights about task patterns and completion likelihood
    """
    try:
        result = rag_system.get_task_insights(str(user_id), task_id)
        if result.get("status") == "error":
            raise HTTPException(status_code=400, detail=result.get("message"))
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Task insights error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/burnout-assessment/{user_id}")
async def get_burnout_assessment(user_id: UUID):
    """
    Assess burnout risk and provide wellness recommendations
    """
    try:
        result = rag_system.get_burnout_assessment(str(user_id))
        if result.get("status") == "error":
            raise HTTPException(status_code=400, detail=result.get("message"))
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Burnout assessment error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/productivity-intelligence/{user_id}")
async def get_productivity_intelligence(user_id: UUID):
    """
    Return structured productivity intelligence for the user.
    Response follows the fixed JSON schema used by the frontend intelligence layer.
    """
    try:
        return rag_system.analyze_productivity_intelligence(str(user_id))
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Productivity intelligence error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
