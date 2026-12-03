#  **************************************************************************  #
#                                                                              #
#                                                         :::      ::::::::    #
#    Makefile                                           :+:      :+:    :+:    #
#                                                     +:+ +:+         +:+      #
#    By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+         #
#                                                 +#+#+#+#+#+   +#+            #
#    Created: 2026/11/20 00:54:14 by ppoco             #+#    #+#              #
#    Updated: 2026/12/03 21:09:58 by debento          ###   ########.fr        #
#                                                                              #
#  **************************************************************************  #

NAME	:= push_swap
CC		:= cc
CFLAGS	:= -Wall -Wextra -Werror

# Os objetos ficam numa pasta propria, fora dos fontes.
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
	sort_utils.c \
	chunk_sort.c \
	chunk_pull.c \
	quick_sort.c \
	quick_split.c \
	quick_move.c

OBJS	:= $(SRCS:%.c=$(OBJ_DIR)/%.o)

.PHONY: all clean fclean re test test-sanitize

all: $(NAME)

# So volta a ligar se algum objeto mudou (sem relink desnecessario).
$(NAME): $(OBJS)
	$(CC) $(CFLAGS) $(OBJS) -o $(NAME)

# Cada objeto depende do seu .c, do header e do Makefile.
# A pasta obj e pre-requisito "order-only" (depois do |): tem de existir,
# mas a sua data nao obriga a recompilar.
$(OBJ_DIR)/%.o: %.c push_swap.h Makefile | $(OBJ_DIR)
	$(CC) $(CFLAGS) -c $< -o $@

$(OBJ_DIR):
	mkdir -p $(OBJ_DIR)

clean:
	rm -rf $(OBJ_DIR) obj-sanitized

fclean: clean
	rm -f $(NAME) push_swap_sanitized

re: fclean all

# Testes (nao fazem parte da entrega avaliada).
test: $(NAME)
	python3 tests/test_cli.py

test-sanitize:
	$(MAKE) NAME=push_swap_sanitized OBJ_DIR=obj-sanitized \
		CFLAGS="-Wall -Wextra -Werror -g -fsanitize=address,undefined" all
	python3 tests/test_cli.py --binary push_swap_sanitized
