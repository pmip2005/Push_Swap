#include "Bench.h"

void	stats_init(t_stats *stats)
{
	/* TODO: initialize the statistics fields you decide to use. */
	*stats = (t_stats){0};
}

int	get_total(t_stats *stats)
{
	return (stats->sa + stats->sb + stats->ss + stats->pa + stats->pb
		+ stats->ra + stats->rb + stats->rr + stats->rra + stats->rrb
		+ stats->rrr);
}
