#ifndef BENCH_H
# define BENCH_H

typedef struct s_stats
{
	double	disorder;
	int	sa;
	int	sb;
	int	ss;
	int	pa;
	int	pb;
	int	ra;
	int	rb;
	int	rr;
	int	rra;
	int	rrb;
	int	rrr;
} t_stats;

void	stats_init(t_stats *stats);
int		get_total(t_stats *stats);

#endif
