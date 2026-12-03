import { afterLoginPath } from './AuthContext';

// o AuthContext importa o cliente da API (axios); aqui só interessa a função pura
jest.mock('../api/client', () => ({
  __esModule: true,
  default: {},
  setUnauthorizedHandler: () => {},
  tokenStore: { get: () => null, set: () => {}, clear: () => {} },
}));

const admin = { role: 'admin' };
const instructor = { role: 'instructor' };
const student = { role: 'student' };

test('sem next, cada perfil vai para a sua área', () => {
  expect(afterLoginPath(admin, null)).toBe('/admin');
  expect(afterLoginPath(instructor, null)).toBe('/instructor');
  expect(afterLoginPath(student, null)).toBe('/my-courses');
});

test('a página inicial e as páginas de entrada não contam como destino', () => {
  expect(afterLoginPath(admin, '/')).toBe('/admin');
  expect(afterLoginPath(instructor, '/?x=1')).toBe('/instructor');
  expect(afterLoginPath(student, '/login')).toBe('/my-courses');
});

test('next de uma área de outro perfil é ignorado', () => {
  expect(afterLoginPath(admin, '/my-courses')).toBe('/admin');
  expect(afterLoginPath(admin, '/checkout/autocad')).toBe('/admin');
  expect(afterLoginPath(instructor, '/admin/orders')).toBe('/instructor');
  expect(afterLoginPath(student, '/admin')).toBe('/my-courses');
  expect(afterLoginPath(student, '/instructor/questions')).toBe('/my-courses');
});

test('next permitido é respeitado', () => {
  expect(afterLoginPath(student, '/courses/autocad')).toBe('/courses/autocad');
  expect(afterLoginPath(student, '/checkout/autocad')).toBe('/checkout/autocad');
  expect(afterLoginPath(admin, '/admin/orders/3')).toBe('/admin/orders/3');
  expect(afterLoginPath(admin, '/instructor')).toBe('/instructor');
  expect(afterLoginPath(instructor, '/notifications')).toBe('/notifications');
});

test('endereços externos são recusados', () => {
  expect(afterLoginPath(student, '//evil.example')).toBe('/my-courses');
  expect(afterLoginPath(admin, 'https://evil.example')).toBe('/admin');
});
