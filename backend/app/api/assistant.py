from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.user import User
from app.schemas.ml import AssistantQuery
from app.api.deps import get_current_user
from app.api.datasets import _get_owned_dataset
from app.services.dataset_service import read_dataset
from app.services.assistant_service import answer_question

router = APIRouter(prefix="/api/assistant", tags=["Analytics Assistant"])


@router.post("/query")
def query_assistant(req: AssistantQuery, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ds = _get_owned_dataset(req.dataset_id, db, user)
    df = read_dataset(ds.file_path)
    result = answer_question(df, req.question)
    return {"question": req.question, **result}
