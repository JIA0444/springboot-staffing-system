package com.attendance.service.impl;

import com.attendance.entity.Dept;
import com.attendance.mapper.DeptMapper;
import com.attendance.service.DeptService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import org.springframework.stereotype.Service;

@Service
public class DeptServiceImpl extends ServiceImpl<DeptMapper, Dept> implements DeptService {
}