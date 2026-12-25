// There is only one thread here, so there is nowhere to move it to. GPL-2.0-or-later
#include <errno.h>
#include <pthread.h>
#include <semaphore.h>
int pthread_getaffinity_np(pthread_t t, size_t n, void *set) { return ENOSYS; }
int pthread_setaffinity_np(pthread_t t, size_t n, const void *set) { return 0; }
int sem_timedwait(sem_t *s, const struct timespec *t) { return sem_trywait(s); }
