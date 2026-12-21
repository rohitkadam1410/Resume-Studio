import os
import logging
from dotenv import load_dotenv

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Load env variables
env_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env")
if os.path.exists(env_path):
    load_dotenv(env_path)
else:
    load_dotenv() # Fallback to default

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from database import init_db
from routers import auth, applications, resume, survey, profile, email
import uvicorn

app = FastAPI()

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Global exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"message": "Internal Server Error", "detail": str(exc)},
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth.router)
app.include_router(applications.router)
app.include_router(resume.router)
app.include_router(survey.router)
app.include_router(profile.router)
app.include_router(email.router)

@app.on_event("startup")
def on_startup():
    """Initialize database and start background tasks."""
    init_db()
    
    # Clean up old temp files on startup
    from cleanup import cleanup_on_startup
    try:
        cleanup_on_startup(max_age_hours=24)
    except Exception as e:
        logger.error(f"Startup cleanup failed: {e}", exc_info=True)
    
    # Schedule periodic cleanup every 6 hours
    from apscheduler.schedulers.asyncio import AsyncIOScheduler
    from cleanup import cleanup_temp_files
    
    scheduler = AsyncIOScheduler()
    scheduler.add_job(
        cleanup_temp_files, 
        'interval', 
        hours=6,
        kwargs={'max_age_hours': 24},
        id='temp_file_cleanup',
        replace_existing=True
    )
    # Gmail sync for connected accounts every 4 hours
    from email_sync import is_configured
    if is_configured():
        from routers.email import sync_all_users
        scheduler.add_job(sync_all_users, 'interval', hours=4, id='email_sync', replace_existing=True)
        logger.info("Scheduled Gmail sync every 4 hours")

    scheduler.start()
    logger.info("Scheduled temp file cleanup every 6 hours")
    
    # Store scheduler in app state for shutdown
    app.state.scheduler = scheduler

@app.on_event("shutdown")
def on_shutdown():
    """Cleanup on application shutdown."""
    if hasattr(app.state, 'scheduler'):
        app.state.scheduler.shutdown()
        logger.info("Scheduler shut down successfully")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
