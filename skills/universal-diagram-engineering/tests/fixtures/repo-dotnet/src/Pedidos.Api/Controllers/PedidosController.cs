using Microsoft.AspNetCore.Mvc;
using Pedidos.Dominio;
using Pedidos.Infra.Persistencia;
namespace Pedidos.Api.Controllers;
public class PedidosController : ControllerBase {
  [HttpPost] public IActionResult Criar(Pedido p, PedidosDb db) => Ok();
}
