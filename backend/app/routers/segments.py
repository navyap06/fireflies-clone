"""Transcript segment soundbite toggling and comment routes."""

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import SegmentComment, TranscriptSegment
from app.services.seed import get_or_create_participant
from app.schemas import (
    SegmentCommentCreate,
    SegmentCommentRead,
    SegmentUpdate,
    TranscriptSegmentRead,
)

router = APIRouter(tags=["segments"])


@router.patch("/api/segments/{segment_id}", response_model=TranscriptSegmentRead)
def update_segment(
    segment_id: int, payload: SegmentUpdate, db: Session = Depends(get_db)
) -> TranscriptSegment:
    """Update soundbite status, speaker label, or text on a transcript utterance."""
    seg = db.scalar(
        select(TranscriptSegment)
        .options(selectinload(TranscriptSegment.comments))
        .where(TranscriptSegment.id == segment_id)
    )
    if not seg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transcript segment not found")

    if payload.is_soundbite is not None:
        seg.is_soundbite = payload.is_soundbite
    if payload.speaker_name is not None and payload.speaker_name.strip():
        clean_speaker = payload.speaker_name.strip()
        seg.speaker_name = clean_speaker
        participant = get_or_create_participant(db, clean_speaker)
        seg.participant_id = participant.id
    if payload.text is not None and payload.text.strip():
        seg.text = payload.text.strip()

    db.commit()
    db.refresh(seg)
    return seg


@router.post("/api/segments/{segment_id}/comments", response_model=SegmentCommentRead, status_code=status.HTTP_201_CREATED)
def add_segment_comment(
    segment_id: int, payload: SegmentCommentCreate, db: Session = Depends(get_db)
) -> SegmentComment:
    """Add a timestamped annotation/comment to a transcript segment."""
    seg = db.get(TranscriptSegment, segment_id)
    if not seg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transcript segment not found")

    comment = SegmentComment(
        segment_id=segment_id,
        author_name=payload.author_name.strip(),
        content=payload.content.strip(),
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return comment


@router.delete("/api/comments/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_comment(comment_id: int, db: Session = Depends(get_db)) -> Response:
    """Delete a comment from a transcript segment."""
    comment = db.get(SegmentComment, comment_id)
    if not comment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comment not found")
    db.delete(comment)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
