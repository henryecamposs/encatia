import '@testing-library/jest-dom/vitest';
import { DemoLocalRepository } from '@/data/demo-repository';

// Inyección exclusiva para entorno Vitest; nunca incluida en el bundle de producción.
(
  globalThis as {
    __ENCATIA_TEST_REPO_FACTORY__?: () => DemoLocalRepository;
  }
).__ENCATIA_TEST_REPO_FACTORY__ = () => new DemoLocalRepository();
