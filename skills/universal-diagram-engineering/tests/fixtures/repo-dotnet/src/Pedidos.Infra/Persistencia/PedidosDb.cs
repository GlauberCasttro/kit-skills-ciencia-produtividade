using Microsoft.EntityFrameworkCore;
using Pedidos.Dominio;
namespace Pedidos.Infra.Persistencia;
public class PedidosDb : DbContext { public DbSet<Pedido> Pedidos => Set<Pedido>(); }
