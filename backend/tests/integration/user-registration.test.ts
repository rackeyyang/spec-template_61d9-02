import request from 'supertest';
import { createServer } from '../../src/server';
import { Express } from 'express';

describe('User Registration Flow Integration Tests', () => {
  let app: Express;

  beforeAll(async () => {
    app = await createServer();
  });

  describe('Complete Registration Flow', () => {
    it('should complete full registration and login flow', async () => {
      const userData = {
        email: 'flow@example.com',
        password: 'password123',
        username: 'flowuser',
      };

      // Step 1: Register user
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      expect(registerResponse.body.success).toBe(true);
      expect(registerResponse.body.data.user.email).toBe(userData.email);
      expect(registerResponse.body.data.token).toBeTruthy();

      const registrationToken = registerResponse.body.data.token;

      // Step 2: Verify token works for authenticated endpoints
      const profileResponse = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${registrationToken}`)
        .expect(200);

      expect(profileResponse.body.success).toBe(true);
      expect(profileResponse.body.data.email).toBe(userData.email);

      // Step 3: Logout
      await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${registrationToken}`)
        .expect(200);

      // Step 4: Verify token is invalidated
      await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${registrationToken}`)
        .expect(401);

      // Step 5: Login again with same credentials
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: userData.email,
          password: userData.password,
        })
        .expect(200);

      expect(loginResponse.body.success).toBe(true);
      expect(loginResponse.body.data.user.email).toBe(userData.email);
      expect(loginResponse.body.data.token).toBeTruthy();
      expect(loginResponse.body.data.token).not.toBe(registrationToken);

      // Step 6: Verify new token works
      const newProfileResponse = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${loginResponse.body.data.token}`)
        .expect(200);

      expect(newProfileResponse.body.success).toBe(true);
      expect(newProfileResponse.body.data.email).toBe(userData.email);
    });

    it('should handle concurrent registration attempts with same email', async () => {
      const userData = {
        email: 'concurrent@example.com',
        password: 'password123',
        username: 'concurrent1',
      };

      const userData2 = {
        email: 'concurrent@example.com',
        password: 'password123',
        username: 'concurrent2',
      };

      // Attempt concurrent registrations
      const [response1, response2] = await Promise.allSettled([
        request(app).post('/api/auth/register').send(userData),
        request(app).post('/api/auth/register').send(userData2),
      ]);

      // One should succeed, one should fail
      const responses = [response1, response2].map(r => 
        r.status === 'fulfilled' ? r.value : null
      ).filter(Boolean);

      const successResponses = responses.filter(r => r.status === 201);
      const errorResponses = responses.filter(r => r.status === 409);

      expect(successResponses).toHaveLength(1);
      expect(errorResponses).toHaveLength(1);

      expect(successResponses[0].body.success).toBe(true);
      expect(errorResponses[0].body.success).toBe(false);
      expect(errorResponses[0].body.code).toBe('DUPLICATE_ENTRY');
    });

    it('should maintain session across multiple requests', async () => {
      const userData = {
        email: 'session@example.com',
        password: 'password123',
        username: 'sessionuser',
      };

      // Register and get token
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      const token = registerResponse.body.data.token;

      // Make multiple authenticated requests
      const requests = Array.from({ length: 5 }, (_, i) =>
        request(app)
          .get('/api/users/profile')
          .set('Authorization', `Bearer ${token}`)
      );

      const responses = await Promise.all(requests);

      responses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.email).toBe(userData.email);
      });
    });

    it('should handle password validation edge cases', async () => {
      const testCases = [
        {
          password: '',
          expectedError: 'password',
        },
        {
          password: '1234567', // 7 chars
          expectedError: 'password',
        },
        {
          password: 'a'.repeat(129), // 129 chars
          expectedError: 'password',
        },
        {
          password: '12345678', // 8 chars, should pass
          shouldPass: true,
        },
      ];

      for (const testCase of testCases) {
        const userData = {
          email: `test-${Date.now()}@example.com`,
          password: testCase.password,
          username: 'testuser',
        };

        const response = await request(app)
          .post('/api/auth/register')
          .send(userData);

        if (testCase.shouldPass) {
          expect(response.status).toBe(201);
          expect(response.body.success).toBe(true);
        } else {
          expect(response.status).toBe(400);
          expect(response.body.success).toBe(false);
          expect(response.body.error.toLowerCase()).toContain(testCase.expectedError);
        }
      }
    });
  });
});