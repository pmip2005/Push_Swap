#  **************************************************************************  #
#                                                                              #
#                                                         :::      ::::::::    #
#    Makefile                                           :+:      :+:    :+:    #
#                                                     +:+ +:+         +:+      #
#    By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+         #
#                                                 +#+#+#+#+#+   +#+            #
#    Created: 2026/11/20 00:54:14 by ppoco             #+#    #+#              #
#    Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr        #
#                                                                              #
#  **************************************************************************  #

NAME	:= push_swap
CC		:= cc
CFLAGS	:= -Wall -Wextra -Werror

# Object files go in their own folder, not next to the sources.
OBJ_DIR	:= obj

SRCS	:= \
	main.c \
	flags.c \
	disorder.c \
	strategy.c \
	bench.c \
	ops_buffer.c \
	ops_output.c \
	stack_basic.c \
	stack_extra.c \
	stack_checks.c \
	op_swap.c \
	op_push.c \
	op_rotate.c \
	op_reverse_rotate.c \
	parse_int.c \
	parse_args.c \
	split_whitespace.c \
	ft_split.c \
	ft_utils.c \
	sort_small.c \
	shapes.c \
	insert_sort.c \
	insert_cost.c \
	lis.c \
	sort_utils.c \
	chunk_sort.c \
	chunk_pull.c \
	quick_sort.c \
	quick_split.c \
	quick_move.c

OBJS	:= $(SRCS:%.c=$(OBJ_DIR)/%.o)

.PHONY: all clean fclean re test test-sanitize

all: $(NAME)

# Links again only if an object changed (no useless relink).
$(NAME): $(OBJS)
	$(CC) $(CFLAGS) $(OBJS) -o $(NAME)

# Each object depends on its .c, the header and the Makefile.
# obj is an "order-only" prerequisite (after the |): it must exist,
# but its date does not make files compile again.
$(OBJ_DIR)/%.o: %.c push_swap.h Makefile | $(OBJ_DIR)
	$(CC) $(CFLAGS) -c $< -o $@

$(OBJ_DIR):
	mkdir -p $(OBJ_DIR)

clean:
	rm -rf $(OBJ_DIR) obj-sanitized

fclean: clean
	rm -f $(NAME) push_swap_sanitized

re: fclean all

# Tests (not part of the graded project).
test: $(NAME)
	python3 tests/test_cli.py

test-sanitize:
	$(MAKE) NAME=push_swap_sanitized OBJ_DIR=obj-sanitized \
		CFLAGS="-Wall -Wextra -Werror -g -fsanitize=address,undefined" all
	python3 tests/test_cli.py --binary push_swap_sanitized
