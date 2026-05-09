/**
 * Authentication middleware
 * Verifies JWT access token and attaches user to request
 */
export async function authMiddleware(request, reply) {
  try {
    await request.jwtVerify();
  } catch (err) {
    reply.status(401).send({
      statusCode: 401,
      error: 'Unauthorized',
      message: 'Invalid or expired token'
    });
  }
}

/**
 * Optional authentication - doesn't fail if no token
 */
export async function optionalAuth(request, reply) {
  try {
    await request.jwtVerify();
  } catch (err) {
    // Ignore errors for optional auth
  }
}

export default authMiddleware;
