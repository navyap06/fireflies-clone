"""Action items CRUD and cross-meeting tasks routes."""

from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import ActionItem, Meeting
from app.schemas import ActionItemCreate, ActionItemRead, ActionItemUpdate

router = APIRouter(tags=["action_items"])


def _to_read(item: ActionItem) -> ActionItemRead:
    return ActionItemRead(
        id=item.id,
        meeting_id=item.meeting_id,
        title=item.title,
        assignee=item.assignee,
        due_date=item.due_date,
        priority=item.priority,
        completed=item.completed,
        source_timestamp=item.source_timestamp,
        created_at=item.created_at,
        meeting_title=item.meeting.title if item.meeting else None,
    )


@router.get("/api/action-items", response_model=list[ActionItemRead])
def list_all_action_items(
    completed: bool | None = None,
    db: Session = Depends(get_db),
) -> list[ActionItemRead]:
    """List action items across all meetings, optionally filtered by completion state."""
    stmt = select(ActionItem).options(selectinload(ActionItem.meeting)).order_by(ActionItem.completed.asc(), ActionItem.id.desc())
    if completed is not None:
        stmt = stmt.where(ActionItem.completed == completed)
    items = db.scalars(stmt)
    return [_to_read(item) for item in items]


def _validate_due_date_not_past(due_date_str: str | None) -> str | None:
    """Validate YYYY-MM-DD due date string and reject dates earlier than today."""
    if due_date_str is None:
        return None
    clean = due_date_str.strip()
    if not clean:
        return None
    try:
        parsed = date.fromisoformat(clean)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Due date must be in YYYY-MM-DD format.",
        ) from exc
    if parsed < datetime.now().date():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Due date cannot be in the past.",
        )
    return clean


@router.post("/api/meetings/{meeting_id}/action-items", response_model=ActionItemRead, status_code=status.HTTP_201_CREATED)
def create_action_item(
    meeting_id: int, payload: ActionItemCreate, db: Session = Depends(get_db)
) -> ActionItemRead:
    """Create a new action item linked to a meeting."""
    meeting = db.get(Meeting, meeting_id)
    if not meeting:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meeting not found")

    validated_due = _validate_due_date_not_past(payload.due_date)

    item = ActionItem(
        meeting_id=meeting_id,
        title=payload.title.strip(),
        assignee=payload.assignee.strip() or "Unassigned",
        due_date=validated_due,
        priority=payload.priority,
        completed=payload.completed,
        source_timestamp=payload.source_timestamp,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    item.meeting = meeting
    return _to_read(item)


@router.patch("/api/action-items/{item_id}", response_model=ActionItemRead)
def update_action_item(
    item_id: int, payload: ActionItemUpdate, db: Session = Depends(get_db)
) -> ActionItemRead:
    """Edit an action item's title, assignee, priority, due date, or completion status."""
    item = db.scalar(select(ActionItem).options(selectinload(ActionItem.meeting)).where(ActionItem.id == item_id))
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Action item not found")

    if payload.title is not None:
        item.title = payload.title.strip()
    if payload.assignee is not None:
        item.assignee = payload.assignee.strip() or "Unassigned"
    if payload.due_date is not None:
        clean_due = payload.due_date.strip()
        if not clean_due:
            item.due_date = None
        elif clean_due != (item.due_date or ""):
            item.due_date = _validate_due_date_not_past(clean_due)
    if payload.priority is not None:
        item.priority = payload.priority
    if payload.completed is not None:
        item.completed = payload.completed

    db.commit()
    db.refresh(item)
    return _to_read(item)


@router.delete("/api/action-items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_action_item(item_id: int, db: Session = Depends(get_db)) -> Response:
    """Delete an action item."""
    item = db.get(ActionItem, item_id)
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Action item not found")
    db.delete(item)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
