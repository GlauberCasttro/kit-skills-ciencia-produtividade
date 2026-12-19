from fastapi import APIRouter
from app.servicos.pedidos import criar
router = APIRouter()
@router.post("/pedidos")
def post(): return criar()
