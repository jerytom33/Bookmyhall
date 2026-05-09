/**
 * Admin middleware - verifies user has admin role
 */
export async function adminMiddleware(request, reply) {
  if (request.user.role !== 'admin') {
    return reply.status(403).send({
      statusCode: 403,
      error: 'Forbidden',
      message: 'Admin access required'
    });
  }
}

export default adminMiddleware;
